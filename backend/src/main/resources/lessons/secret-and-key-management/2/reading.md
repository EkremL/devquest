## Resolve runtime configuration by environment

~~~mission
commission-vault-custody
~~~

~~~passage
study-process-env
~~~
### Treat process variables as runtime delivery

An environment variable can deliver a secret at runtime. Scope access to the process and account for diagnostics, child processes and operational tooling that might expose it.

~~~passage
study-config-boundary
~~~
### Keep configuration schema separate from values

Keep configuration structure and secret references in the image or repository. Resolve secret material at runtime and avoid publishing it in packaged files or diagnostic output.

~~~passage
study-runtime-manager
~~~
### Resolve managed secrets using workload identity

A secret manager can centralize access policy, runtime delivery, rotation and audit. A workload identity should have only the operation and target it needs.

~~~passage
study-environment-isolation
~~~
### Isolate credentials and trust across environments

Development and production have separate credentials, policy and ownership. The same image can run in both environments with different runtime identity and secret references.

## Trace the boundary around a signing key

~~~mission
verify-secret-access-matrix
~~~

~~~passage
study-private-custody
~~~
### Authorize use without copying private material

Where supported, grant the workload a signing operation while the key stays in protected custody. Separate signing permission, key export and audit reading.

## Stage planned rotation before publishing new signatures

~~~mission
verify-key-overlap-window
~~~

~~~passage
study-key-rotation
~~~
### Separate cutover from retirement

Publish and observe the replacement verification material before switching signers. Retain old verification across the controlled acceptance window. If a key is exposed, follow the separate incident policy.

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

Commit references, schemas and harmless samples. Protect credentials from source, build outputs and logs. A clean current file says nothing about what was previously published.

~~~passage
study-git-ignore
~~~
### Understand the boundary of an ignore rule

An ignore rule helps prevent new untracked secret files from being added. It does not remove already tracked data or rewrite distributed history.

~~~passage
study-repository-scanning
~~~
### Use a redacted detection and response workflow

Use preventive scanning and access controls, then act on verified findings. A clean scanner result is useful evidence within its coverage and detection limits.

~~~passage
study-git-exposure
~~~
### Contain exposure before cleanup

Revoke or replace exposed material, assess affected scope and distribution, and coordinate cleanup. Removing one revision alone leaves existing copies and previously issued credentials to handle.

## Review the whole operational boundary

~~~mission
review-secret-release
~~~

~~~passage
study-operational-controls
~~~
### Separate workload access, rotation and emergency response

Separate deployment, signing, rotation and audit responsibilities. Verify the workload can perform the required operation and prove permission outside its environment or role is refused.
