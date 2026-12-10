## Keep query structure and data separate

~~~mission
compare-bound-query-channel
~~~

~~~passage
study-sql-boundary
~~~
### Identify the database parser boundary

SQL injection is a failure to keep untrusted data outside query structure. The code owns the template and chooses its structural variants.

~~~passage
study-bound-parameters
~~~
### Bind a typed value to a parameter slot

Pass values such as a report title through JDBC or ORM parameter binding. A placeholder supplies data according to the driver, not an arbitrary query fragment or identifier.

The offline example calls Spring JDBC's named-parameter preparation utilities and Spring Web's HTML text escaping. It verifies the translated placeholder and the distinct binding value, then encodes an ordinary stored note. It does not execute the prepared query or model a browser.

~~~java
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterUtils;
import org.springframework.web.util.HtmlUtils;

class ReportBoundaries {
    public static void main(String[] args) {
        var sql = NamedParameterUtils.parseSqlStatement(
                "SELECT id FROM reports WHERE title = :title");
        String[] titles = {"Release notes", "Owner's notes", ""};
        for (String title : titles) {
            var parameters = new MapSqlParameterSource("title", title);
            require("SELECT id FROM reports WHERE title = ?".equals(
                    NamedParameterUtils.substituteNamedParameters(sql, parameters)));
            require(title.equals(
                    NamedParameterUtils.buildValueArray(sql, parameters, null)[0]));
        }
        require("&lt;Draft&gt; &amp; review".equals(
                HtmlUtils.htmlEscape("<Draft> & review")));
        require("Release notes".equals(HtmlUtils.htmlEscape("Release notes")));
    }

    private static void require(boolean result) {
        if (!result) {
            throw new AssertionError("Boundary example failed");
        }
    }
}
~~~

[JDBC PreparedStatement, Java 25](https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/PreparedStatement.html).

## Choose structure from code-owned options

~~~mission
resolve-query-identifiers
~~~

~~~passage
study-jpa-query-policy
~~~
### Keep repository search paths explicit

JPQL and repository abstractions still require safe parameter binding. Prefer named parameters and code-owned choices for structure. Treat native SQL as a separate review boundary.

~~~passage
study-native-query-policy
~~~
### Review the SQL that actually reaches the driver

For native queries, bind data and select identifiers only from a closed, code-owned mapping. Inspect the real query and test benign boundary values with the actual database driver.

## Follow stored text to its consumer

~~~mission
assign-safe-data-consumers
~~~

~~~passage
study-browser-script-boundary
~~~
### Identify where browser execution becomes possible

An API response can later feed a browser document. The consuming context determines how data is interpreted. JSON served correctly is no guarantee about how another page renders it.

~~~passage
study-output-encoding
~~~
### Encode for the actual output context

Use an encoder or safe sink appropriate to the destination. Text nodes, JSON responses and validated URL values use different rules. Sanitization is an additional concern when accepting rich text intentionally.

~~~passage
study-stored-source-data
~~~
### Keep stored text untrusted on retrieval

Saving a note does not change its provenance. Treat stored text as untrusted at every later consumer, including exports, administrative views and email rendering.

## Keep attachments behind a release decision

~~~mission
validate-upload-boundary
~~~

~~~passage
study-upload-policy
~~~
### Quarantine until the full policy passes

Keep a new attachment quarantined until appropriate size, type, content and authorization checks complete. A name or declared type alone cannot make it safe to release.

## Review the report feature end to end

~~~mission
verify-injection-defenses
~~~

~~~passage
study-html-response
~~~
### Treat HTML-producing routes as rendering boundaries

Serve the right media type and keep user-authored text in safe rendering contexts. Use Content Security Policy as a separate restriction, and review private attachment retrieval and output handling together.
