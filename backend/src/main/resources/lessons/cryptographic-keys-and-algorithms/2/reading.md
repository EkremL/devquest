## Compare who can sign

~~~mission
compare-delivered-key-capability
~~~

~~~passage
study-secret-keys
~~~
### Secret keys

Move the shared secret to the verification side. Every holder can produce and check a MAC, so all holders lie inside the same signing boundary.

~~~passage
study-public-private-keys
~~~
### Public and private keys

The issuer controls a private signing key. A public verifier can check a signature without obtaining signing capability. Bind the public material to the configured issuer.

~~~passage
study-hmac-overview
~~~
### HMAC overview

HS256 applies HMAC with SHA-256 to the JWS signing input. Its possession and integrity guarantee holds within the parties trusted to share the secret.

~~~passage
study-rsa-overview
~~~
### RSA overview

The RSA probe checks one fixed signature against two public keys. The intended key verifies the signed bytes. The unrelated key fails. No RSA private key is sent to the browser.

### Execute HMAC and RSA over local fixture bytes

This runs real Java cryptography with generated, throwaway keys. It prints no key or signature and creates no JWT. A production verifier should use a maintained JOSE library for parsing, policy and verification.

~~~java
import java.nio.charset.StandardCharsets;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.Signature;
import javax.crypto.KeyGenerator;
import javax.crypto.Mac;

class SigningKeyExample {
    public static void main(String[] args) throws Exception {
        byte[] original = "support-fixture-v1".getBytes(StandardCharsets.UTF_8);
        byte[] changed = "support-fixture-v2".getBytes(StandardCharsets.UTF_8);
        var secrets = KeyGenerator.getInstance("HmacSHA256");
        secrets.init(256);
        var mac = Mac.getInstance("HmacSHA256");
        mac.init(secrets.generateKey());
        byte[] tag = mac.doFinal(original);
        if (!MessageDigest.isEqual(tag, mac.doFinal(original))
                || MessageDigest.isEqual(tag, mac.doFinal(changed))) {
            throw new AssertionError("Unexpected HMAC result");
        }

        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        var pair = generator.generateKeyPair();
        var signature = Signature.getInstance("SHA256withRSA");
        signature.initSign(pair.getPrivate());
        signature.update(original);
        byte[] signed = signature.sign();
        signature.initVerify(pair.getPublic());
        signature.update(original);
        if (!signature.verify(signed)) throw new AssertionError("Original rejected");
        signature.update(changed);
        if (signature.verify(signed)) throw new AssertionError("Changed bytes accepted");
    }
}
~~~

## Review the algorithm and key contract

~~~mission
audit-jwt-key-policy
~~~

~~~passage
study-signature-algorithm
~~~
### Signing algorithm selection

Choose an approved algorithm and compatible material through verifier configuration. The received alg can help select a permitted case within that policy.

~~~passage
study-signature-key-length
~~~
### Key length

For JOSE, HS256 requires a key at least as long as the 256-bit hash output, and RS256 uses RSA keys of at least 2048 bits. Follow your organization’s policy and algorithm-specific requirements.

## Prepare a signing key for deployment

~~~mission
prepare-jwt-key-material
~~~

~~~passage
study-key-generation
~~~
### Key generation

Use a cryptographically secure random generator or an approved managed signing service. Short human-readable passphrases are unsuitable HMAC signing keys.

~~~passage
study-key-storage
~~~
### Key storage

Restrict raw signing material to its owning deployment or managed service. Separate runtime access, backup, incident handling and public distribution.

## Rotate without breaking valid tokens

~~~mission
measure-rotation-overlap
~~~

~~~passage
study-key-rotation
~~~
### Key rotation

Publish Key B before issuing with it. Keep A as long as eligible tokens need it, allowing for cache propagation and declared clock tolerance. An emergency compromise follows separate withdrawal policy.

~~~passage
study-key-id
~~~
### `kid` header

A kid identifies a candidate inside the configured issuer registry. It supplies no provenance by itself. Treat labels as scoped, including during cache refresh.

## Investigate an untrusted header

~~~mission
enforce-jwt-algorithm-boundary
~~~

~~~passage
study-signing-encryption
~~~
### Signing versus encryption

A JWS protects integrity. Its encoded content stays readable. Confidentiality uses a separate encryption mechanism or omitting unnecessary fields.

~~~passage
study-trusted-algorithm
~~~
### Never trusting the token-declared algorithm blindly

Keep the locally approved algorithm and key type in policy. Inspect malformed or unexpected headers as inputs without letting them add algorithms or trust origins.

### Pin the deployment algorithm and public key source

In Spring Boot 4.1's Resource Server configuration, an explicit JWK Set URI gives the verifier a deployment-owned source. Keeping an issuer URI alongside it retains issuer validation. The example uses a fictional issuer and omits the rest of the deployment configuration, including the audience and token profile checks from Session 4.1.

~~~text
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://issuer.example.test
spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://issuer.example.test/keys
spring.security.oauth2.resourceserver.jwt.jws-algorithms=RS256
~~~

[Spring Security trusted algorithms](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)
