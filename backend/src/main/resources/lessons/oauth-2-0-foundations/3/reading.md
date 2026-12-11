## Trace the Authorization Code sequence

~~~mission
route-oauth-protocol-messages
~~~

~~~passage
study-oauth-owner
~~~
### Find the resource owner

The resource owner can grant access to the protected resource. In this example the person participates in the delegated authorization flow.

~~~passage
study-oauth-client
~~~
### Assign a client role to the application

The client requests authorization and acts with the resulting access token. Public clients cannot rely on a distributed client secret for identity.

~~~passage
study-oauth-auth-server
~~~
### Locate the authorization server

The authorization server applies grant policy and issues tokens. It may have separate front-channel authorization and back-channel token endpoints.

~~~passage
study-oauth-resource-server
~~~
### Locate the resource server

The resource server accepts intended evidence and evaluates resource policy. The authorization server does not replace this local responsibility.

~~~passage
study-oauth-code
~~~
### Trace the Authorization Code grant

Place the authorization interaction and code callback in the browser channel. The console correlates the returned state against the initiating request. Only then can it send the code and original verifier to the token endpoint.

~~~passage
study-oauth-authorization-endpoint
~~~
### Keep the browser exchange at the authorization endpoint

The front-channel endpoint handles the browser-mediated authorization interaction. Protect the registered redirect and bind the response to its initiating transaction.

## Verify code redemption evidence

~~~mission
match-oauth-redemption-evidence
~~~

~~~passage
study-oauth-pkce
~~~
### Bind redemption with PKCE S256

The authorization server saves the S256 challenge when it starts the code transaction. At redemption it compares the challenge derived from the presented verifier. The docket independently checks the code lifetime and refuses reuse. A matching callback state does not replace proof at the token endpoint. [PKCE](https://www.rfc-editor.org/rfc/rfc7636.html#section-4)

~~~java
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;

class PkceVectorEvidence {
    // Public RFC 7636 Appendix B values, never runtime credentials.
    static final String VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    static final String CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";

    static String s256(String verifier) throws NoSuchAlgorithmException {
        if (!verifier.matches("[A-Za-z0-9._~-]{43,128}")) {
            throw new IllegalArgumentException("Invalid verifier syntax");
        }
        byte[] hash = MessageDigest.getInstance("SHA-256")
                .digest(verifier.getBytes(StandardCharsets.US_ASCII));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
    }

    static boolean matches(String savedChallenge, String submittedVerifier)
            throws NoSuchAlgorithmException {
        return MessageDigest.isEqual(savedChallenge.getBytes(StandardCharsets.US_ASCII),
                s256(submittedVerifier).getBytes(StandardCharsets.US_ASCII));
    }

    public static void main(String[] args) throws Exception {
        if (!CHALLENGE.equals(s256(VERIFIER)) || !matches(CHALLENGE, VERIFIER)) {
            throw new AssertionError("RFC vector did not match");
        }
        if (matches(CHALLENGE, "x".repeat(43))) {
            throw new AssertionError("A different valid verifier was accepted");
        }
        try {
            s256("x".repeat(42));
            throw new AssertionError("A short verifier was accepted");
        } catch (IllegalArgumentException expected) {
            // RFC 7636 requires at least 43 characters.
        }
    }
}
~~~

~~~passage
study-oauth-token-endpoint
~~~
### Send token requests to the token endpoint

The client presents the grant and appropriate proof at the token endpoint. A confidential client authenticates as required by its registered policy.

## Compare machine grant and token paths

~~~mission
compare-oauth-token-paths
~~~

~~~passage
study-oauth-access
~~~
### Use access tokens for the protected resource

The resource receives a scoped access token after token exchange. It checks the intended access evidence and applies the local operation policy. A code belongs at the token endpoint, while any refresh token belongs only in the issuer’s renewal flow.

~~~passage
study-oauth-refresh
~~~
### Use refresh tokens only for renewal

A refresh token can obtain new access tokens from the issuer under policy. Keep it with the authorized client and token endpoint.

~~~passage
study-oauth-client-grant
~~~
### Use Client Credentials for service-owned authority

Client Credentials represents the confidential client’s own authorization. A person’s delegation or authentication is outside this grant.

~~~passage
study-oauth-format
~~~
### Choose a supported token representation

OAuth does not require access tokens to be JWTs. A resource can validate a JWT profile locally or rely on an authorized introspection contract for an opaque token.

## Apply scope and consent

~~~mission
apply-scope-and-consent
~~~

~~~passage
study-oauth-scope
~~~
### Compare requested and issued scopes

Scope describes the requested or granted capability vocabulary. Verify the returned scope and resource policy before using the grant.

~~~passage
study-oauth-consent
~~~
### Treat consent as provider policy

Consent is the resource owner’s authorization decision under the deployment. The issuer may issue reduced scope or refuse a request according to policy.

## Review the OAuth contract

~~~mission
prove-independent-oauth-grant-paths
~~~

~~~passage
study-oauth-framework
~~~
### Classify OAuth as delegation

OAuth supplies authorization delegation mechanisms. A token’s wire representation and any login identity protocol are separate contracts.
