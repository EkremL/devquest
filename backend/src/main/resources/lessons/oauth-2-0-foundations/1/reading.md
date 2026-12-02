## Trace the Authorization Code sequence

~~~mission
trace-oauth-code-flow
~~~

~~~passage
study-oauth-owner
~~~
### Find the resource owner

The resource owner is an entity capable of granting access to a protected resource. The fictional Reports owner is human and interacts with the authorization server. The client is a different role.

~~~passage
study-oauth-client
~~~
### Assign a client role to the application

The client requests protected access. The fixture uses a confidential server-side web application that can protect client authentication material. A public client cannot safely authenticate with a static secret distributed to users. Registration defines the grant and endpoints for this deployment. [Spring OAuth2 Client registration](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/client/core.html)

~~~passage
study-oauth-auth-server
~~~
### Locate the authorization server

The authorization server obtains or evaluates the authorization decision and issues credentials under its policy. A deployment can combine multiple logical roles. Hosting an endpoint in the same process does not erase its protocol responsibility.

~~~passage
study-oauth-resource-server
~~~
### Locate the resource server

The resource server hosts and protects the API operations. It validates presented access evidence using its configured contract and applies permission to the current operation and record. It never treats an authorization code as an API access grant.

~~~passage
study-oauth-code
~~~
### Trace the Authorization Code grant

The client sends the browser to the authorization endpoint. The provider verifies the user and obtains authorization according to policy. It returns a short-lived, single-use code at the registered redirect. The client confirms its transaction state and makes a separate token request. The example keeps both state and S256, plus client authentication for the confidential profile. [OAuth protocol](https://www.rfc-editor.org/rfc/rfc6749.html)

~~~passage
study-oauth-authorization-endpoint
~~~
### Keep the browser exchange at the authorization endpoint

The authorization endpoint handles the browser-mediated grant request. Use the pre-registered callback and verify correlation before continuing. RFC 9700 requires exact redirect URI matching with the documented native localhost port exception. The fictional web client has no such exception. [OAuth security best current practice](https://www.rfc-editor.org/rfc/rfc9700.html)

## Verify code redemption evidence

~~~mission
verify-pkce-redemption
~~~

~~~passage
study-oauth-pkce
~~~
### Bind redemption with PKCE S256

The client generates an unpredictable code verifier per request and sends its SHA-256 base64url challenge at authorization. At the token endpoint the server derives the challenge from the submitted verifier and compares it with the bound value. A verifier mismatch rejects redemption. PKCE is distinct from client authentication and exact redirect validation. The Java 25 example verifies the public Appendix B vector and negative cases locally. It is a transformation test, not an authorization server. [PKCE](https://www.rfc-editor.org/rfc/rfc7636.html)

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

The client sends direct HTTPS token requests. Code redemption, Client Credentials and refresh have distinct grant parameters and client authentication requirements. Present the code and verifier only under the proper code-grant contract. The token endpoint result furnishes access evidence or an error.

## Compare machine grant and token paths

~~~mission
compare-oauth-token-paths
~~~

~~~passage
study-oauth-access
~~~
### Use access tokens for the protected resource

The client presents the issued access token to the intended resource. Bearer access tokens require protection in transit and storage. Check intended audience, validity and required privilege under the resource policy. An access token is not automatically a user identity assertion for the client. [Bearer token usage](https://www.rfc-editor.org/rfc/rfc6750.html)

~~~passage
study-oauth-refresh
~~~
### Use refresh tokens only for renewal

When the provider issues a refresh token, the client presents it to the authorization server’s token endpoint for renewed access under policy. It is never sent to the resource API. Client Credentials normally does not include refresh tokens. Treat any renewal and replay controls as distinct requirements.

~~~passage
study-oauth-client-grant
~~~
### Use Client Credentials for service-owned authority

A confidential client authenticates and obtains an access token at the token endpoint under its permitted scopes. This flow has no browser redirect or inherent human user. The resource independently authorizes operations performed under the service grant.

~~~passage
study-oauth-format
~~~
### Choose a supported token representation

The same logical protocol can issue opaque or JWT access tokens. This fixture pairs an opaque reference with configured introspection and a JWT with configured signature and claims validation. Real deployments choose their verifier intentionally. Both need intended audience and resource policy. [Spring opaque-token support](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/resource-server/opaque-token.html)

## Apply scope and consent

~~~mission
apply-scope-and-consent
~~~

~~~passage
study-oauth-scope
~~~
### Compare requested and issued scopes

Scopes limit what is delegated by the credential. The provider can grant fewer scopes than requested. The client must use the issued scope. The resource checks action scope and its own record policy separately. A read grant under this fixture never authorizes an edit.

~~~passage
study-oauth-consent
~~~
### Treat consent as provider policy

The authorization server decides how to present or obtain approval. A prior grant or organizational policy may affect the interaction. The same provider evaluates the authority and limits of the requested access. Consent does not override record ownership.

## Review the OAuth contract

~~~mission
review-oauth-protocol
~~~

~~~passage
study-oauth-framework
~~~
### Classify OAuth as delegation

OAuth specifies how a client obtains limited authorization. A deployment can use Authorization Code for a user’s delegated access and Client Credentials for a machine’s own access. OAuth is not a token data format or a client login protocol by itself. User authentication at the authorization server is distinct from a standardized login assertion for the client.
