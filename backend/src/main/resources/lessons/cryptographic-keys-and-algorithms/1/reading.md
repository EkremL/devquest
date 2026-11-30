## Compare who can sign

~~~mission
compare-jwt-signing-roles
~~~

~~~passage
study-secret-keys
~~~
### Secret keys

Keep a shared secret inside the intended signing trust boundary. Every holder of an HMAC verification secret can also create valid MACs.

~~~passage
study-public-private-keys
~~~
### Public and private keys

The asymmetric fixture keeps the private signing key at the issuer. Distribute only trusted public verification keys and authenticate their issuer association.

~~~passage
study-hmac-overview
~~~
### HMAC overview

HS256 means HMAC with SHA-256. The verifier recomputes the tag using a shared secret and compares it using an authentication-tag comparison. It provides integrity and shared-key authentication.

~~~passage
study-rsa-overview
~~~
### RSA overview

RS256 uses RSASSA-PKCS1-v1_5 with SHA-256. Sign with the private key and verify with the associated public key. RSA signature and encryption schemes serve different purposes. [JSON Web Algorithms](https://www.rfc-editor.org/rfc/rfc7518.html)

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

Select an algorithm based on approved cryptography, deployment control and interoperability. The support API uses RS256 so separately deployed verifiers need no private signing material. Pin the algorithm by issuer and token profile.

~~~passage
study-signature-key-length
~~~
### Key length

JOSE requires at least 256 bits of key material for HS256 and at least a 2048-bit RSA modulus for RS256. These are different measurements. Enforce current organizational policy in addition to JOSE minimums. [Algorithm requirements](https://www.rfc-editor.org/rfc/rfc7518.html#section-3)

## Prepare a signing key for deployment

~~~mission
prepare-jwt-key-material
~~~

~~~passage
study-key-generation
~~~
### Key generation

Use a cryptographic generator backed by an appropriate provider or managed key service. Java KeyGenerator generates secret keys and KeyPairGenerator generates key pairs. Specify parameters under the chosen policy. Human phrases lack appropriate entropy.

~~~passage
study-key-storage
~~~
### Key storage

Protect private and secret keys in a managed key service, HSM or protected keystore as deployment requirements dictate. Restrict operations, maintain protected backups and audit access. Do not put private material in source control, frontend code, images or logs. An asymmetric JWKS contains public verification material.

## Rotate without breaking valid tokens

~~~mission
rotate-jwt-keyset
~~~

~~~passage
study-key-rotation
~~~
### Key rotation

Publish the next public key first and allow caches to observe it before issuing with the private key. Retain the previous verification key through the last accepted old token, including leeway, and then retire it. Incident recovery may deliberately retire it earlier and invalidate still-current tokens.

~~~passage
study-key-id
~~~
### `kid` header

A key ID names a candidate in the configured issuer-scoped key set. It does not authorize use or identify a trusted source. An unknown ID can trigger a bounded refresh of that already configured source or rejection. The candidate must also match the allowed algorithm and purpose.

## Investigate an untrusted header

~~~mission
enforce-jwt-algorithm-boundary
~~~

~~~passage
study-signing-encryption
~~~
### Signing versus encryption

Trust in the signing key enables integrity and signer authentication. Signed-only payloads remain readable. JWE provides confidentiality under its encryption policy. Keep sensitive claims out unless the contract actually requires them and provides appropriate protection.

~~~passage
study-trusted-algorithm
~~~
### Never trusting the token-declared algorithm blindly

Compare the header to a configured algorithm for the intended issuer and token profile. Select a compatible trusted key and reject missing, unknown and mismatched combinations. Use a maintained JOSE library and keep trust independent of unverified token fields. [JWT Best Current Practice](https://www.rfc-editor.org/rfc/rfc8725.html#section-3.1)

### Pin the deployment algorithm and public key source

In Spring Boot 4.1's Resource Server configuration, an explicit JWK Set URI gives the verifier a deployment-owned source. Keeping an issuer URI alongside it retains issuer validation. The example uses a fictional issuer and omits the rest of the deployment configuration, including the audience and token profile checks from Session 4.1.

~~~text
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://issuer.example.test
spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://issuer.example.test/keys
spring.security.oauth2.resourceserver.jwt.jws-algorithms=RS256
~~~

[Spring Security trusted algorithms](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/jwt.html)
