// 定义对话请求、会话条件、追问、商品及报价的数据结构。
package cn.xunwu;

import java.util.List;
import java.util.Map;

final class ConversationTypes {
    private ConversationTypes() {}

    record Created(String id) {}
    record TurnInput(String text, String optionId) {}
    record Criteria(String category, String format, String model, String spec, String usage,
                    Integer budgetCents, Boolean budgetUnlimited, Boolean noiseCancellation) {
        static final Criteria EMPTY = new Criteria(null, null, null, null, null, null, null, null);
    }
    record Option(String id, String label) {}
    record Question(String field, String prompt, List<Option> options) {}
    record SessionState(Criteria criteria, Question question) {}
    record TurnResult(String status, String dataSource, Criteria criteria, Question question,
                      List<ProductResult> products, List<PlatformResult> platforms, String message) {}
    record PlatformResult(String platform, String status) {}
    record ProductResult(String id, String name, String brand, String model, String spec, String image,
                         Map<String, String> evidence, String reason, List<Offer> offers) {}
    record Offer(String id, String platform, String sku, int itemPriceCents, int requiredFeeCents,
                 int totalCents, String status, String terms, String checkedAt, String sales,
                 Double stars, Integer ratingCount, String purchaseUrl) {}
}
