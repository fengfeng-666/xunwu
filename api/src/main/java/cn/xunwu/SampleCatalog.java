// 加载联调用商品及报价，按已确认条件筛选样本并模拟平台检索状态。
package cn.xunwu;

import static cn.xunwu.ConversationTypes.*;

import java.io.IOException;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

@Component
class SampleCatalog {
    private static final List<String> PLATFORMS = List.of("taobao", "jd", "pdd");
    private final List<Variant> variants;
    private final Set<String> failedPlatforms;

    record Variant(String id, String category, String format, boolean noiseCancellation, String name, String brand,
                   String model, String spec, String image, Map<String, String> evidence, List<SampleOffer> offers) {}

    record SampleOffer(String id, String platform, String sku, int itemPriceCents, int requiredFeeCents,
                       String status, String terms, String checkedAt, String sales, Double stars, Integer ratingCount) {
        Offer toOffer() {
            String purchaseUrl = status.equals("available") ? "https://example.com/xunwu/" + platform + "/" + id : null;
            return new Offer(id, platform, sku, itemPriceCents, requiredFeeCents, itemPriceCents + requiredFeeCents,
                    status, terms, checkedAt, sales, stars, ratingCount, purchaseUrl);
        }
    }

    SampleCatalog(JsonMapper mapper, @Value("${xunwu.sample.failed-platforms}") String failures) throws IOException {
        try (var source = new ClassPathResource("sample-catalog.json").getInputStream()) {
            variants = mapper.readerForListOf(Variant.class).readValue(source);
        }
        failedPlatforms = Arrays.stream(failures.split(",")).map(String::strip).filter(value -> !value.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
        if (!PLATFORMS.containsAll(failedPlatforms)) {
            throw new IllegalArgumentException("SAMPLE_FAILED_PLATFORMS accepts taobao,jd,pdd");
        }
    }

    List<InferenceClient.ModelHint> models() {
        return variants.stream().map(Variant::model).distinct()
                .map(model -> {
                    var matching = variants.stream().filter(variant -> variant.model().equals(model)).toList();
                    return new InferenceClient.ModelHint(model, matching.get(0).category(), matching.stream().map(Variant::spec).toList());
                }).toList();
    }

    List<PlatformResult> platformResults() {
        return PLATFORMS.stream().map(name -> new PlatformResult(name, failedPlatforms.contains(name) ? "failed" : "searched")).toList();
    }

    boolean allFailed() {
        return failedPlatforms.size() == PLATFORMS.size();
    }

    List<ProductResult> search(Criteria criteria) {
        return variants.stream()
                .filter(variant -> variant.category().equals(criteria.category()))
                .filter(variant -> criteria.format() == null || criteria.format().equals("any") || variant.format().equals(criteria.format()))
                .filter(variant -> criteria.model() == null || variant.model().equals(criteria.model()))
                .filter(variant -> criteria.spec() == null || variant.spec().contains(criteria.spec()))
                .filter(variant -> !Boolean.TRUE.equals(criteria.noiseCancellation()) || variant.noiseCancellation())
                .map(variant -> result(variant, criteria.budgetCents()))
                .filter(product -> product.offers().stream().anyMatch(offer -> offer.status().equals("available")))
                .sorted(Comparator.comparingInt(SampleCatalog::lowestAvailableCost).thenComparing(ProductResult::id))
                .limit(3).toList();
    }

    private ProductResult result(Variant variant, Integer budget) {
        List<Offer> offers = variant.offers().stream()
                .filter(offer -> !failedPlatforms.contains(offer.platform()))
                .map(SampleOffer::toOffer)
                .filter(offer -> !offer.status().equals("available") || budget == null || offer.totalCents() <= budget)
                .sorted(Comparator.comparingInt(Offer::totalCents).thenComparing(Offer::id)).toList();
        return new ProductResult(variant.id(), variant.name(), variant.brand(), variant.model(), variant.spec(),
                variant.image(), variant.evidence(), variant.evidence().get("summary"), offers);
    }

    private static int lowestAvailableCost(ProductResult product) {
        return product.offers().stream().filter(offer -> offer.status().equals("available"))
                .mapToInt(Offer::totalCents).min().orElseThrow();
    }
}
