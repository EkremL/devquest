## Resolve runtime configuration by environment

~~~mission
separate-secret-sources
~~~

~~~passage
study-process-env
~~~
### Treat process variables as runtime delivery

Spring Boot 4.1 can bind operating-system environment variables into configuration using its property-source and relaxed-binding rules. Variables can reduce reliance on embedded values, but other processes, crash diagnostics, child processes and tools may expose them according to platform permissions. Protect the process and limit diagnostics. Validate missing values with redacted errors and never use a production fallback for development. [Spring Boot 4.1 externalized configuration](https://docs.spring.io/spring-boot/4.1/reference/features/external-config.html).

~~~passage
study-config-boundary
~~~
### Keep configuration schema separate from values

Track property names, harmless defaults and references. Application artifacts, container images and build output should contain no usable secret. Prefer centrally managed runtime delivery or a protected mounted config tree where suitable. Control file ownership, permissions, backups, and display through app diagnostics. Secret material has the same confidentiality requirements whether it arrives through a file or a variable.

~~~passage
study-runtime-manager
~~~
### Resolve managed secrets using workload identity

A managed service supports restricted access, versions, rotation and audit. Authenticate the workload with its own identity, authorize only the required environment and operations, and avoid a broad bootstrap credential. Plan transient outage behavior and bounded caching if policy permits it. Missing required or unauthorized production values should prevent starting or continuing affected operations. Verify retrieval, redaction and denial separately.

~~~passage
study-environment-isolation
~~~
### Isolate credentials and trust across environments

Give development and production separate identities, values, key versions, and access rules. Share safe configuration schema and deployment artifact when practical. A development permission or a compromised local fixture should have no production reach. Verify startup in both environments and deny production lookups from development.

## Trace the boundary around a signing key

~~~mission
verify-secret-access-matrix
~~~

~~~passage
study-private-custody
~~~
### Authorize use without copying private material

Asymmetric signers use a private key. Verifiers usually need the public portion. Keep production private keys in a managed signer, approved protected keystore or hardware module according to the threat model. A non-exportable key can be used through the service without exposing its bytes to the workload. Limit which key, algorithm, purpose and identity may request a signature. Control backups and recovery according to key type, policy and platform. Public key distribution still needs integrity and an authentic origin. [OWASP key management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html).

## Stage planned rotation before publishing new signatures

~~~mission
rotate-signing-key-safely
~~~

~~~passage
study-key-rotation
~~~
### Separate cutover from retirement

Generate new signing material inside the custody boundary. Publish an authenticated new public verification key and allow time for verifier refresh before switching signing. Keep old public verification material through the maximum expected validity window and propagation allowance. Retire it once valid old artifacts have drained. The previous private key does not need to stay available to verifiers, and the signer should stop using it for new artifacts. If a key is compromised, use the emergency policy to withdraw trust, evaluate impact and recover rather than assuming planned overlap is safe.

The Java example uses actual Ed25519 operations on two ephemeral test pairs in memory. It checks public verification state around a planned cutover, without modeling time, a key service, TLS, or a live token issuer. Production also verifies artifact claims and lifetime and obtains the verification catalog from a trusted source.

~~~java
import static java.nio.charset.StandardCharsets.UTF_8;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.Signature;
import java.util.HashMap;
import java.util.Map;

class RotationProof {
    public static void main(String[] args) throws Exception {
        var generator = KeyPairGenerator.getInstance("Ed25519");
        var previous = generator.generateKeyPair();
        var current = generator.generateKeyPair();
        var artifact = "fictional-release".getBytes(UTF_8);
        byte[] before = sign(previous.getPrivate(), artifact);
        byte[] after = sign(current.getPrivate(), artifact);

        Map<String, PublicKey> catalog = new HashMap<>();
        catalog.put("old", previous.getPublic());
        require(verify(catalog.get("old"), artifact, before));
        require(!verify(catalog.get("new"), artifact, after));
        catalog.put("new", current.getPublic());
        require(verify(catalog.get("new"), artifact, after));
        require(verify(catalog.get("old"), artifact, before));
        require(!verify(catalog.get("new"), artifact, before));
        require(!verify(catalog.get("new"), "different-fixture".getBytes(UTF_8), after));
        catalog.remove("old");
        require(!verify(catalog.get("old"), artifact, before));
        require(verify(catalog.get("new"), artifact, after));
    }

    private static byte[] sign(PrivateKey key, byte[] artifact) throws Exception {
        var signature = Signature.getInstance("Ed25519");
        signature.initSign(key);
        signature.update(artifact);
        return signature.sign();
    }

    private static boolean verify(PublicKey key, byte[] artifact, byte[] proof) throws Exception {
        if (key == null) {
            return false;
        }
        var signature = Signature.getInstance("Ed25519");
        signature.initVerify(key);
        signature.update(artifact);
        return signature.verify(proof);
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("Rotation verification contract failed");
        }
    }
}
~~~

[Java 25 Signature API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/security/Signature.html).

## Trace what survives a repository change

~~~mission
trace-secret-exposure-response
~~~

~~~passage
study-no-source-secrets
~~~
### Keep usable values outside versioned history

Track a sample template with placeholders and documented inputs. Do not store keys, passwords or tokens in committed files, documentation, build scripts, generated fixtures, or logs. A private repository still has clones, backups, CI artifacts and different access needs. An intended secret belongs in a protected runtime channel.

~~~passage
study-git-ignore
~~~
### Understand the boundary of an ignore rule

An ignore rule applies to candidate untracked paths. Already tracked files still need explicit repository treatment. Previous committed content remains available in history even if the file is ignored and deleted in a later commit. An ignore rule prevents ordinary local staging accidents, while scanning and review provide independent controls.

~~~passage
study-repository-scanning
~~~
### Use a redacted detection and response workflow

Scan changes before integration and audit authorized repository history according to policy. Scanners can miss formats and can report false positives. Route redacted findings to owners, verify suspected exposure using approved procedures without copying the value into tickets, and track remediation. Scanning is a detection layer with a defined scope and response owner.

~~~passage
study-git-exposure
~~~
### Contain exposure before cleanup

Treat a committed usable value as exposed. Revoke or rotate it, move consumers to an authorized replacement, and verify the old value can no longer be used. Review access and use during the exposure window. Coordinate repository cleanup, downstream artifact remediation and communication with owners. History cleanup cannot make existing copies disappear. [OWASP secrets management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).

## Review the whole operational boundary

~~~mission
review-secret-release
~~~

~~~passage
study-operational-controls
~~~
### Separate workload access, rotation and emergency response

Scope each identity to the necessary environment, key, operation and purpose. Separate signing from rotation administration. Use approval and time-bounded emergency access where appropriate, and audit both attempts and effective actions without material values. Review access periodically. Test least-privilege failures, revoked access, key-service unavailability and a planned rotation. Keep startup, health information and operational support redacted. Continue to Assessment after all four release controls pass.
