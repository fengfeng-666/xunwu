// 校验并合并购物条件，处理用户点选，并根据缺失条件生成追问。
package cn.xunwu;

import static cn.xunwu.ConversationTypes.*;

import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

final class DialogueRules {
    private record Category(String id, String label, String prompt, Map<String, String> formats, List<Integer> budgets) {}

    private static final List<Category> CATEGORIES = List.of(
            new Category("computer", "电脑", "想买笔记本还是台式电脑？",
                    Map.of("laptop", "笔记本", "desktop", "台式机"), List.of(3000, 5000, 7000, 10000)),
            new Category("headphones", "耳机", "你偏好哪种佩戴方式？",
                    Map.of("overEar", "头戴式", "inEar", "入耳式"), List.of(300, 500, 800, 1200)),
            new Category("food", "食品", "你想找哪一类食品？",
                    Map.of("snacks", "零食", "instant", "速食", "fresh", "水果生鲜"), List.of(30, 50, 100, 200)));

    private DialogueRules() {}

    static Criteria confirm(Criteria before, Criteria candidate, List<InferenceClient.ModelHint> models) {
        if (candidate == null) {
            return before;
        }
        var modelHint = models.stream().filter(hint -> hint.model().equals(candidate.model())).findFirst().orElse(null);
        Category proposed = category(candidate.category());
        if ((candidate.category() != null && proposed == null)
                || (candidate.model() != null && modelHint == null)
                || (modelHint != null && proposed != null && !proposed.id().equals(modelHint.category()))) {
            return before;
        }
        String categoryId = modelHint == null ? candidate.category() : modelHint.category();
        if (categoryId != null && !categoryId.equals(before.category())) {
            before = Criteria.EMPTY;
        }
        categoryId = prefer(categoryId, before.category());
        Category profile = category(categoryId);
        String format = candidate.format();
        if (format != null && (profile == null || !(format.equals("any") || profile.formats().containsKey(format)))) {
            return beforeWithCategory(before, categoryId);
        }
        String model = prefer(candidate.model(), before.model());
        String spec = Objects.equals(model, before.model()) ? before.spec() : null;
        if (candidate.spec() != null && model != null && !candidate.spec().isBlank() && candidate.spec().length() <= 60) {
            spec = candidate.spec();
        }
        Integer budget = before.budgetCents();
        Boolean unlimited = before.budgetUnlimited();
        if (Boolean.TRUE.equals(candidate.budgetUnlimited()) && candidate.budgetCents() == null) {
            budget = null;
            unlimited = true;
        } else if (candidate.budgetCents() != null && candidate.budgetCents() > 0
                && !Boolean.TRUE.equals(candidate.budgetUnlimited())) {
            budget = candidate.budgetCents();
            unlimited = false;
        }
        String usage = candidate.usage() != null && Set.of("commute", "office").contains(candidate.usage())
                ? candidate.usage() : before.usage();
        Boolean noise = "headphones".equals(categoryId) ? prefer(candidate.noiseCancellation(), before.noiseCancellation()) : null;
        return new Criteria(categoryId, prefer(format, before.format()), model, spec, usage, budget, unlimited, noise);
    }

    static Criteria select(Criteria before, Question question, String optionId) {
        String value = optionId.substring(question.field().length() + 1);
        return switch (question.field()) {
            case "category" -> beforeWithCategory(before, value);
            case "format" -> new Criteria(before.category(), value, before.model(), before.spec(), before.usage(),
                    before.budgetCents(), before.budgetUnlimited(), before.noiseCancellation());
            case "budget" -> new Criteria(before.category(), before.format(), before.model(), before.spec(), before.usage(),
                    value.equals("any") ? null : Integer.valueOf(value), value.equals("any"), before.noiseCancellation());
            default -> throw new IllegalStateException("Unknown question field");
        };
    }

    static Question question(Criteria criteria, String suggestion) {
        Category category = category(criteria.category());
        if (category == null) {
            return new Question("category", "你想买哪一类商品？",
                    CATEGORIES.stream().map(item -> new Option("category:" + item.id(), item.label())).toList());
        }
        if (criteria.model() != null) {
            return null;
        }
        boolean needsFormat = criteria.format() == null
                && !(Boolean.TRUE.equals(criteria.noiseCancellation()) && "commute".equals(criteria.usage()));
        boolean needsBudget = criteria.budgetCents() == null && !Boolean.TRUE.equals(criteria.budgetUnlimited());
        if (needsFormat && !("budget".equals(suggestion) && needsBudget)) {
            var options = new ArrayList<Option>();
            category.formats().entrySet().stream().sorted(Map.Entry.comparingByKey())
                    .forEach(entry -> options.add(new Option("format:" + entry.getKey(), entry.getValue())));
            options.add(new Option("format:any", "不限"));
            return new Question("format", category.prompt(), List.copyOf(options));
        }
        if (needsBudget) {
            var options = new ArrayList<Option>();
            var display = NumberFormat.getIntegerInstance(Locale.US);
            category.budgets().forEach(amount -> options.add(new Option("budget:" + amount * 100, display.format(amount) + " 元以内")));
            options.add(new Option("budget:any", "不限"));
            return new Question("budget", "你的预算上限是多少？", List.copyOf(options));
        }
        return null;
    }

    private static Criteria beforeWithCategory(Criteria before, String category) {
        return new Criteria(category, before.format(), before.model(), before.spec(), before.usage(),
                before.budgetCents(), before.budgetUnlimited(), before.noiseCancellation());
    }

    private static Category category(String id) {
        return CATEGORIES.stream().filter(item -> item.id().equals(id)).findFirst().orElse(null);
    }

    private static <Value> Value prefer(Value proposed, Value before) {
        return proposed == null ? before : proposed;
    }
}
