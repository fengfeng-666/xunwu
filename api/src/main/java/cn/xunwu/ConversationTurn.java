// 将每轮对话的请求和响应映射到数据库，并关联所属会话。
package cn.xunwu;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
class ConversationTurn {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @Column(nullable = false, length = 36)
    String conversationId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    String requestJson;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    String responseJson;

    protected ConversationTurn() {}

    ConversationTurn(String conversationId, String requestJson, String responseJson) {
        this.conversationId = conversationId;
        this.requestJson = requestJson;
        this.responseJson = responseJson;
    }
}
