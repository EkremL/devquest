## Follow the identity graph

~~~mission
rebuild-account-memberships
~~~

~~~passage
study-user-entity
~~~
### User entity

Iris lost one assignment and can still read tickets. Follow her stable account ID through the membership graph, remove the redundant route to the grant and inspect which account and role rows survive. The row represents a stored identity. An authenticated principal represents the caller in a particular security context. A username can change while the account ID and membership references remain stable.

~~~passage
study-role-entity
~~~
### Role entity

A role is a reusable bundle such as Support. Store its unique code separately from assignments. A role has no effect on Iris until a trusted membership links her account to it.

~~~passage
study-permission-entity
~~~
### Permission entity

An atomic permission names an action such as ticket:read. A role may count as an authority in a Spring application, but Spring Security does not infer the grant graph stored in your tables. Explicitly map trusted stored codes to authorities at the authentication boundary. The application still enforces resource scope.

## Trace membership and grants

~~~mission
trace-identity-memberships
~~~

~~~passage
study-user-role
~~~
### User-role relationship

Membership is many-to-many. Record an account–role pair once. An explicit membership entity usually fits audit attributes such as who granted the role. When removing an assignment, delete the association without deleting the role shared by other users.

~~~passage
study-role-permission
~~~
### Role-permission relationship

A separate role–permission pair determines which actions a role grants. Two paths can reach the same permission. The dossier shows both role-permission rows as long as the roles exist, and updates the effective grant set as memberships change. Check Ren’s separate path after Iris loses hers. Project effective codes as a set, and remember that removing one role leaves grants arriving through other memberships.

## Separate the account switches

~~~mission
inspect-account-lifecycle
~~~

~~~passage
study-unique-identifier
~~~
### Unique email or username

This fixture trims and lowercases usernames before lookup or write. Keep an authoritative unique constraint on the stored canonical identifier; an application pre-check cannot serialize competing requests. If the product supports both email and username as login identifiers, define normalization and uniqueness for each explicitly.

~~~passage
study-enabled-state
~~~
### Account enabled state

Enabled means active under application policy. A disabled account in this model needs a lifecycle decision to become active. In Spring Security the mapping is isEnabled(). It is distinct from entitlement, which comes from grants.

~~~passage
study-locked-state
~~~
### Account locked state

Locked means the account is temporarily or administratively barred. Map it as isAccountNonLocked() = !locked. Evaluate both booleans separately, including the case where both deny access. These stored flags do not automatically revoke previously issued sessions or tokens.

~~~passage
study-audit-timestamps
~~~
### Audit timestamps

Use an instant-like timestamp for createdAt and updatedAt. Keep createdAt stable on updates. A database DEFAULT supplies an insert value, but does not update the column on later writes. Bulk imports and direct SQL need the same update policy. Two timestamps are not an audit event history.

## Race two identity writes

~~~mission
probe-identity-constraints
~~~

~~~passage
study-database-constraints
~~~
### Database constraints

Use NOT NULL with UNIQUE for a mandatory identifier. Use paired primary keys to reject duplicate associations and foreign keys to reject references to missing parent rows. In PostgreSQL, one of two racing inserts for the same canonical identifier will be rejected if the competing transaction commits. Treat pre-checks as convenience. The database constraint decides the race. [PostgreSQL constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)

~~~text
CREATE TABLE account (
    id bigint PRIMARY KEY,
    login_key text NOT NULL UNIQUE,
    enabled boolean NOT NULL,
    locked boolean NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE app_role (id bigint PRIMARY KEY, code text NOT NULL UNIQUE);
CREATE TABLE permission (id bigint PRIMARY KEY, code text NOT NULL UNIQUE);
CREATE TABLE account_role (
    account_id bigint REFERENCES account(id),
    role_id bigint REFERENCES app_role(id),
    PRIMARY KEY (account_id, role_id)
);
CREATE TABLE role_permission (
    role_id bigint REFERENCES app_role(id),
    permission_id bigint REFERENCES permission(id),
    PRIMARY KEY (role_id, permission_id)
);
~~~

## Approve the identity contract

~~~mission
verify-account-projection-change
~~~

~~~passage
study-safe-projection
~~~
### Avoiding sensitive fields in responses

In the release check, compare the entity-shaped response before and after the proposed recoveryRef column. Select only id and displayName, then verify that the response stays fixed while the database still rejects a missing role reference. Project a public profile from an explicit allowlist. A password verifier, recovery metadata and internal security flags stay in the server-side model unless a specific authorized contract needs them. Returning the persistence entity also couples API exposure to future entity changes. The Java fixture uses records to keep the example small. DevQuest's application DTO conventions remain class-based.

~~~java
class IdentityProjectionExample {
    record Account(long id, String displayName, String verifier,
                   boolean enabled, boolean locked) {}
    record Profile(long id, String displayName) {}

    static Profile publicView(Account account) {
        return new Profile(account.id(), account.displayName());
    }

    static boolean eligible(Account account) {
        return account.enabled() && !account.locked();
    }

    public static void main(String[] args) {
        var account = new Account(7, "Iris", "fixture-verifier", true, true);
        if (eligible(account) || !publicView(account).equals(new Profile(7, "Iris"))) {
            throw new AssertionError("Locked account or profile contract violated");
        }
        if (!eligible(new Account(8, "Ari", "fixture-verifier", true, false))) {
            throw new AssertionError("Active account denied");
        }
        if (eligible(new Account(9, "Ren", "fixture-verifier", false, false))) {
            throw new AssertionError("Disabled account admitted");
        }
    }
}
~~~
