
## Assemble the repository

~~~mission
stage-repository-artifacts
~~~

~~~passage
study-setup-repository
~~~
### Decide what a fresh clone can reconstruct

A Java file can be in the working tree and absent from the next commit. In the workshop the working tree is the edited material, the index records what will go into the commit, and the tracked clean source is inherited. Staging a modified README records its current content. A later edit stays outside the index until staged again. Review the index with `git diff --cached` before committing.

In the GitHub interface, choose a repository owner, a name and a deliberate visibility setting. For an existing local history, an empty remote avoids introducing another initial commit. Connect the remote after inspecting it and publish only when the staged snapshot is ready. A practice repository can reproduce code, test fixtures and example variable names. Keep real credentials and private notes local.

## Build the learning workflow

~~~mission
bind-learning-observations
~~~

~~~passage
study-setup-roadmap
~~~
### Separate the study plan from evidence that a change works

Put the complete Roadmap under version control. It says what to practice and leaves unresolved topics visible. In the exercise a happy-path result survives an unsafe policy. The anonymous request reveals the overlooked boundary. Record the implementation revision, test input, expected response and observed response. Repeat both cases after a repair. A result from an earlier source revision remains useful history but does not verify the current code.

## Review documentation claims

~~~mission
review-repository-diff
~~~

~~~passage
study-setup-readme
~~~
### Make the README a dashboard a teammate can verify

Start with the purpose, the build and start commands, and the known project state. Link the Roadmap and architecture rather than pasting their contents. If three liveness tests passed at e18, say exactly that. A reader should be able to follow a link from a claim to the command, revision and result that support it.

~~~passage
study-setup-template
~~~
### Give each lesson note the same evidence trail

Record the objective, the source revision, the command, the expected outcome, the observed outcome and the next check. Include a meaningful rejection when the feature protects a boundary. Keep failing evidence that explains a later repair, and label it with the older revision so it does not look like a current result.

~~~passage
study-setup-architecture
~~~
### Record decisions at their real boundaries

The architecture record identifies components, responsibilities and where data crosses a boundary. A browser calling an application and an application connecting to PostgreSQL are two distinct connections. When security enters the picture, locate both identity verification and the decision to permit a protected operation. Mark which arrows describe confirmed behavior and which are still design intent.

## Trace commits and milestones

~~~mission
move-verified-references
~~~

~~~passage
study-setup-commits
~~~
### Open the staged patch before giving it a name

A commit subject such as `test: cover missing credentials` says what the snapshot changes. Use one consistent convention, keep the change reviewable and be specific about its purpose. A new local commit advances the current branch. Publishing that branch explicitly moves the corresponding remote reference when accepted. In actual Git, `origin/main` is the local view of the remote-tracking ref, updated by synchronization. The rail assumes a successful push and no competing remote updates.

~~~passage
study-setup-module-tags
~~~
### Attach the module label to the tested commit

Review the exact revision, its positive and negative tests and its known gaps. Give the reviewed commit a milestone label, for example with an annotated tag. In this fixture, branch publication alone does not publish a tag. Publish the intended tag explicitly, and verify what the receiver can fetch. If an earlier release-candidate tag is already shared, retain it and publish a distinct verified milestone. The exercise models ordinary branch and tag publication with no automatic tag-follow policy.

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

Compile the exact source with javac using the project JDK. Run the class to compare the passing receipt with stale or missing evidence. It models the decision from supplied observations.

## Prepare a safe repository handoff

~~~mission
reconstruct-remote-handoff
~~~

~~~passage
study-setup-notes
~~~
### Keep module notes in a directory with a clear audience

Create module note directories before their first use, for example `docs/modules/00/` for shareable learning notes and `.local/modules/00/` for private work. Empty directories are not committed on their own. Give a public directory a useful tracked index when it needs to exist in a clone. Check the remote snapshot as a receiver would see it. A new ignore rule does not unstage an indexed file or remove previously published content. The final simulation makes the replacement candidate clean. If sensitive data were exposed in a real remote, that would require a separate incident response.
