// 协调推理、追问、样本检索与理由回退，并在事务中保存会话和轮次。
package cn.xunwu;

import static cn.xunwu.ConversationTypes.*;
import static cn.xunwu.InferenceClient.*;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

@Service
class ConversationService {
    private final EntityManager database;
    private final JsonMapper json;
    private final InferenceClient inference;
    private final SampleCatalog catalog;

    ConversationService(EntityManager database, JsonMapper json, InferenceClient inference, SampleCatalog catalog) {
        this.database = database;
        this.json = json;
        this.inference = inference;
        this.catalog = catalog;
    }

    @Transactional
    public Created create() {
        var id = UUID.randomUUID().toString();
        database.persist(new Conversation(id, json.writeValueAsString(new SessionState(Criteria.EMPTY, null))));
        return new Created(id);
    }

    @Transactional
    public TurnResult respond(String id, TurnInput input) {
        Conversation conversation = database.find(Conversation.class, id, LockModeType.PESSIMISTIC_WRITE);
        if (conversation == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "找不到此对话");
        }
        SessionState state = json.readValue(conversation.stateJson, SessionState.class);
        Criteria criteria = state.criteria();
        String suggestion = null;
        if (input.optionId() != null) {
            if (state.question() == null || state.question().options().stream().noneMatch(option -> option.id().equals(input.optionId()))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "选项不属于当前追问");
            }
            criteria = DialogueRules.select(criteria, state.question(), input.optionId());
        } else {
            var models = catalog.models();
            var extraction = inference.requirements(new RequirementsInput(input.text(), criteria, models));
            if (extraction != null && extraction.candidates() != null) {
                criteria = DialogueRules.confirm(criteria, extraction.candidates(), models);
                suggestion = extraction.suggestedQuestion();
            }
        }
        Question question = DialogueRules.question(criteria, suggestion);
        TurnResult response = answer(criteria, question);
        conversation.stateJson = json.writeValueAsString(new SessionState(criteria, question));
        database.persist(new ConversationTurn(id, json.writeValueAsString(input), json.writeValueAsString(response)));
        return response;
    }

    private TurnResult answer(Criteria criteria, Question question) {
        if (question != null) {
            return new TurnResult("question", "sample", criteria, question, List.of(), List.of(), question.prompt());
        }
        var platforms = catalog.platformResults();
        if (catalog.allFailed()) {
            return new TurnResult("search_failed", "sample", criteria, null, List.of(), platforms, "暂时无法检索，请稍后再试。");
        }
        var products = catalog.search(criteria);
        if (products.isEmpty()) {
            return new TurnResult("no_results", "sample", criteria, null, List.of(), platforms, "样本中没有满足当前条件的可用报价。");
        }
        var requested = products.stream().map(product -> new ReasonProduct(product.id(), product.evidence())).toList();
        var reasonOutput = inference.reasons(new ReasonsInput(requested));
        List<ProductResult> explained = products.stream().map(product -> applyReason(product, reasonOutput)).toList();
        return new TurnResult("recommendations", "sample", criteria, null, explained, platforms, "为你找到这些样本商品");
    }

    private ProductResult applyReason(ProductResult product, ReasonsResult output) {
        if (output == null || output.reasons() == null || output.reasons().size() > 3) {
            return product;
        }
        var matches = output.reasons().stream().filter(reason -> reason != null && product.id().equals(reason.productId())).toList();
        if (matches.size() != 1) {
            return product;
        }
        var reason = matches.get(0);
        if (reason.evidenceRefs() == null || reason.evidenceRefs().size() != 1 || reason.evidenceRefs().get(0) == null
                || reason.text() == null || !reason.text().equals(product.evidence().get(reason.evidenceRefs().get(0)))) {
            return product;
        }
        return new ProductResult(product.id(), product.name(), product.brand(), product.model(), product.spec(),
                product.image(), product.evidence(), reason.text(), product.offers());
    }
}
