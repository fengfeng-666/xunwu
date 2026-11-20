// 提供 Spring Boot 业务服务的启动入口。
package cn.xunwu;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class XunwuApplication {
    public static void main(String[] args) {
        SpringApplication.run(XunwuApplication.class, args);
    }
}
