// 调用内部推理服务抽取购物条件和推荐理由，并处理请求超时或失败。
package cn.xunwu;

import static cn.xunwu.ConversationTypes.Criteria;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;

@Component
class InferenceClient {
    private static final Logger LOG = LoggerFactory.getLogger(InferenceClient.class);
    private final RestClient client;

    InferenceClient(@Value("${xunwu.inference.base-url}") String baseUrl,
                    @Value("${xunwu.inference.timeout-ms}") long timeoutMs) {
        Duration timeout = Duration.ofMillis(timeoutMs);
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(timeout).build());
        factory.setReadTimeout(timeout);
        client = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    record ModelHint(String model, String category, List<String> specs) {}
    record RequirementsInput(String text, Criteria confirmed, List<ModelHint> models) {}
    record RequirementsResult(Criteria candidates, String suggestedQuestion) {}
    record ReasonProduct(String productId, Map<String, String> evidence) {}
    record ReasonsInput(List<ReasonProduct> products) {}
    record Reason(String productId, String text, List<String> evidenceRefs) {}
    record ReasonsResult(List<Reason> reasons) {}

    RequirementsResult requirements(RequirementsInput input) {
        return request("requirements", input, RequirementsResult.class);
    }

    ReasonsResult reasons(ReasonsInput input) {
        return request("reasons", input, ReasonsResult.class);
    }

    private <Result> Result request(String endpoint, Object input, Class<Result> resultType) {
        try {
            return client.post().uri("/internal/v1/inference/" + endpoint)
                    .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                    .body(input).retrieve().body(resultType);
        } catch (RestClientException | org.springframework.http.converter.HttpMessageConversionException exception) {
            LOG.warn("Sample inference {} unavailable ({})", endpoint, exception.getClass().getSimpleName());
            return null;
        }
    }
}
