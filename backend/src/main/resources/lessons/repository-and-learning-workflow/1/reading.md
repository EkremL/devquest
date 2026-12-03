## Assemble the repository

~~~mission
place-learning-repository-files
~~~

~~~passage
study-setup-repository
~~~
### Organize a GitHub repository

For a real practice project, choose repository visibility deliberately and create or connect the GitHub remote once the tracked tree is reviewable. Keep `src/main`, `src/test`, the build descriptor, and shared project docs together. Supply environment variable names and examples using placeholders. Store actual values and raw personal notes outside tracked history. Review `git status --short` and `git diff --cached` before any commit. These commands inspect local state. Creating a GitHub repository is a separate remote operation and the lab never contacts GitHub.

## Build the learning workflow

~~~mission
assemble-learning-feedback-loop
~~~

~~~passage
study-setup-roadmap
~~~
### Use the Roadmap as a plan

Track the complete curriculum and keep its identifiers stable when a title or priority changes. Use a topic to select a small implementation and a predicted outcome. Reproduce a failing case, collect diagnostic evidence, verify the fix and record its scope. A reading acknowledgement records participation. Implementation and verification produce distinct evidence for what the learner can do.

## Review documentation claims

~~~mission
reconcile-repository-claims
~~~

~~~passage
study-setup-readme
~~~
### Give the README a useful dashboard

Start with purpose and prerequisites, provide one reproducible setup and test path, then link the Roadmap, design and recent evidence. Mark known limits clearly. A startup screenshot supports a startup claim under its recorded configuration. A scoped denial test supports that denial under its fixture assumptions.

~~~passage
study-setup-template
~~~
### Create a lesson template with an evidence trail

Record objective, starting assumption, implementation change, commands, observed behavior, explanation and outstanding work. Include an expected success and a meaningful rejection where the topic involves a boundary. A reviewer should be able to locate the source and test that support each conclusion.

~~~passage
study-setup-architecture
~~~
### Document architecture and trust boundaries

Write down the components, their responsibilities and the data that crosses their boundaries. Identify where credentials are verified and where a protected record decision occurs. Capture why a decision was made, its alternatives and the tests that exercise it. Label diagrams as intended or observed so planned arrows are easy to distinguish from verified behavior.

## Trace commits and milestones

~~~mission
trace-learning-git-references
~~~

~~~passage
study-setup-commits
~~~
### Use commit subjects to describe a coherent change

Choose a convention and apply it consistently. In Report Ledger, `test: cover missing credentials` describes a small reviewable change. Inspect the staged patch before recording the local snapshot. A normal branch push updates a remote ref with the selected local history. Local commits can be reviewed while disconnected.

~~~passage
study-setup-module-tags
~~~
### Tag a reviewed module revision

Define an explicit module gate: implementation exists, the relevant positive and negative tests ran, and known gaps are recorded. Point an annotated module tag at the reviewed revision. Inspect tags with `git tag --list`; a local tag requires a separate deliberate publication. Course material and a checked box alone do not establish the gate.

~~~java
record ModuleEvidence(String revision, String testedRevision, boolean positivePassed,
                      boolean negativePassed, boolean claimsReviewed) {
    boolean ready() {
        return revision.equals(testedRevision) && positivePassed && negativePassed && claimsReviewed;
    }

    public static void main(String[] args) {
        check(new ModuleEvidence("r2", "r2", true, true, true), true);
        check(new ModuleEvidence("r2", "r1", true, true, true), false);
        check(new ModuleEvidence("r2", "r2", true, false, true), false);
    }

    static void check(ModuleEvidence candidate, boolean expected) {
        if (candidate.ready() != expected) {
            throw new AssertionError(candidate);
        }
    }
}
~~~

Compile with `javac ModuleEvidence.java`, then run `java ModuleEvidence`. This program checks supplied evidence flags and revision equality. Git and the actual project tests supply those inputs separately. [Java 25 compiler documentation](https://docs.oracle.com/en/java/javase/25/docs/specs/man/javac.html)

## Prepare a safe repository handoff

~~~mission
review-learning-repository-handoff
~~~

~~~passage
study-setup-notes
~~~
### Keep module notes searchable and safe

Organize shared notes with numbered directories such as `docs/modules/01/`. Use a sanitized reproduction with commands, expected and actual behavior, and follow-up questions. Raw logs and private commentary can live in a separate private note store. If a credential has entered Git history, contain and rotate it under the relevant incident process. An ignore rule only affects untracked files.
