// 提供创建会话和提交对话轮次的 HTTP 接口，并校验客户端输入。
package cn.xunwu;

import static cn.xunwu.ConversationTypes.*;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/conversations")
class ConversationController {
    private final ConversationService conversations;

    ConversationController(ConversationService conversations) {
        this.conversations = conversations;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Created create() {
        return conversations.create();
    }

    @PostMapping("/{id}/turns")
    TurnResult turn(@PathVariable String id, @RequestBody JsonNode payload) {
        if (!payload.isObject() || payload.size() != 1) {
            throw invalid();
        }
        if (payload.has("text") && payload.get("text").isString()) {
            String text = payload.get("text").asString().strip();
            if (!text.isBlank() && text.codePointCount(0, text.length()) <= 160) {
                return conversations.respond(id, new TurnInput(text, null));
            }
        }
        if (payload.has("optionId") && payload.get("optionId").isString()) {
            String option = payload.get("optionId").asString();
            if (!option.isBlank() && option.length() <= 64) {
                return conversations.respond(id, new TurnInput(null, option));
            }
        }
        throw invalid();
    }

    private ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "提交一项有效的 text 或 optionId");
    }
}
