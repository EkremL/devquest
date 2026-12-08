## Follow the identity graph

~~~mission
edit-account-role-paths
~~~

~~~passage
study-user-entity
~~~
### User entity

Iris’s stored ID stays fixed even if her login name changes. An authenticated principal describes the caller in a specific security context. Watch which stored relationships change as you remove Iris’s paths.

~~~passage
study-role-entity
~~~
### Role entity

Support is a reusable row. Removing an assignment removes only that account’s connection to it.

~~~passage
study-permission-entity
~~~
### Permission entity

A permission names an action, such as ticket:read. The application maps stored codes to trusted Spring authorities and separately enforces resource scope.

## Trace membership and grants

~~~mission
trace-identity-memberships
~~~

~~~passage
study-user-role
~~~
### User-role relationship

A unique account–role pair records membership. Use an explicit join entity when the assignment needs attributes such as who granted it.

~~~passage
study-role-permission
~~~
### Role-permission relationship

A role–permission pair records a grant. If two paths reach a code, deduplicate the effective authority while retaining both paths in storage.

## Separate the account switches

~~~mission
inspect-account-lifecycle
~~~

~~~passage
study-unique-identifier
~~~
### Unique email or username

Normalize deliberately before lookup and write. This fixture trims and lowercases. Use an authoritative unique constraint on the canonical key.

~~~passage
study-enabled-state
~~~
### Account enabled state

Enabled is an account eligibility flag, mapped to isEnabled(). It is independent of entitlement.

~~~passage
study-locked-state
~~~
### Account locked state

Map a stored locked flag to !locked for isAccountNonLocked(). A flag change does not by itself revoke previously issued sessions or tokens.

~~~passage
study-audit-timestamps
~~~
### Audit timestamps

Keep createdAt stable and advance updatedAt on mutation. A database DEFAULT sets an insert value. Use a separate event trail for a full audit.

## Race two identity writes

~~~mission
probe-identity-constraints
~~~

~~~passage
study-database-constraints
~~~
### Database constraints

NOT NULL plus UNIQUE protects the canonical key. Paired primary keys reject duplicate links and foreign keys reject missing parents. A second PostgreSQL insert competing for the same unique key fails if the other transaction commits. [PostgreSQL constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)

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
seal-profile-projection
~~~

~~~passage
study-safe-projection
~~~
### Avoiding sensitive fields in responses

Add recoveryRef to the entity and inspect the response. Select only id and displayName to decouple the API from storage changes. Keep verifiers, recovery metadata and internal flags private unless an explicitly authorized contract needs them. The Java fixture uses small records for the example.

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
