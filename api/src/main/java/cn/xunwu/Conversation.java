// 将会话标识、已确认条件和当前追问映射到数据库。
package cn.xunwu;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
class Conversation {
    @Id
    @Column(length = 36)
    String id;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    String stateJson;

    protected Conversation() {}

    Conversation(String id, String stateJson) {
        this.id = id;
        this.stateJson = stateJson;
    }
}
