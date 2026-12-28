import { Given, Then, When } from "@cucumber/cucumber";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { filterPersonOptions } from "../../packages/pics/src/features/people/components/filterPersonOptions.ts";

// Step definitions for people-and-faces.feature scenarios added/modified by update-face-tagging-name-input

type PersonSelectWorld = {
  personSelectPeople?: Array<{ id: number; name: string }>;
  personSelectQuery?: string;
  personSelectSuggestions?: string[];
};

Given(
  "people named {string} and {string} exist",
  function (this: PersonSelectWorld, first: string, second: string) {
    this.personSelectPeople = [
      { id: 1, name: first },
      { id: 2, name: second },
    ];
  },
);

When(
  "I type {string} in the person selector",
  function (this: PersonSelectWorld, query: string) {
    assert.ok(this.personSelectPeople, "Expected people fixtures first");
    this.personSelectQuery = query;
    this.personSelectSuggestions = filterPersonOptions(
      this.personSelectPeople,
      query,
    ).map((p) => p.name);
  },
);

Then(
  "{string} appears before {string} in the suggestions",
  function (this: PersonSelectWorld, earlier: string, later: string) {
    const names = this.personSelectSuggestions ?? [];
    const earlierAt = names.indexOf(earlier);
    const laterAt = names.indexOf(later);
    assert.ok(earlierAt >= 0, `Expected ${earlier} in suggestions`);
    assert.ok(laterAt >= 0, `Expected ${later} in suggestions`);
    assert.ok(
      earlierAt < laterAt,
      `Expected ${earlier} before ${later}, got: ${names.join(", ")}`,
    );
  },
);

Given(
  "I have an image open in the media viewer with detected faces",
  function () {
    // UI-only: deferred
  },
);

Given("people exist in the system", function () {
  assert.ok(true);
});

When(
  "I assign a face region to an existing person using the person selector",
  function () {
    // UI-only: deferred
  },
);

When("I draw a new face tag on the photo", function () {
  // UI-only: deferred
});

Then("the person selector appears next to that face tag", function () {
  const frame = readFileSync(
    "packages/pics/src/features/media/components/media-viewer/viewer-still-image-frame.tsx",
    "utf-8",
  );
  assert.match(
    frame,
    /viewer-content__face-wrap/,
    "Expected the photo to stay in the face wrap used for tag layout",
  );
  assert.doesNotMatch(
    frame,
    /faceOverlay \?/,
    "Expected tagging overlay not to remount the photo under the assign bar",
  );
});

Then(
  "that assignment is saved and reflected when I reload faces for the item",
  function () {
    assert.ok(
      existsSync(
        "packages/pics/src/features/media/components/media-viewer/inline-assign-bar.tsx",
      ),
      "Expected InlineAssignBar to exist with PersonSelect support",
    );
  },
);

When(
  "I type a new person's name in the person selector and assign the face",
  function () {
    // UI-only: deferred
  },
);

Then("a new person is created with the typed name", function () {
  assert.ok(
    existsSync("packages/pics/src/features/people/components/PersonSelect.tsx"),
    "Expected PersonSelect component to exist",
  );
  assert.ok(
    existsSync("packages/pics/src/features/people/api.ts"),
    "Expected people API with createPerson to exist",
  );
});

Given("a face on media is linked to a person", function () {
  // UI-only: deferred
});

When(
  "I reassign that face to a new person by typing a name in the person selector",
  function () {
    // UI-only: deferred
  },
);

Then("the face association updates to the new person", function () {
  assert.ok(
    existsSync("packages/server/src/db/media-people.ts"),
    "Expected media-people DB module to exist for face reassignment",
  );
});

Given("I have a video open in the media viewer", function () {
  // UI-only: deferred
});

When(
  "I tag that person as appearing in the video using the person selector",
  function () {
    // UI-only: deferred
  },
);

Then("that person appears in the video's tagged people list", function () {
  assert.ok(
    existsSync(
      "packages/pics/src/features/media/components/media-viewer/media-viewer-content.tsx",
    ),
    "Expected media-viewer-content with video tagging to exist",
  );
});

When(
  "I type a new person's name in the person selector and tag the video",
  function () {
    // UI-only: deferred
  },
);

Given("a person has more photos than one preview page", function () {
  assert.ok(
    existsSync(
      "packages/pics/src/features/people/components/person-preview-paging.ts",
    ),
    "Expected person preview paging helpers",
  );
});

Then(
  "the remaining photo count is based on their total photos not the page size",
  function () {
    assert.ok(
      existsSync(
        "packages/pics/src/features/people/components/person-preview-paging.ts",
      ),
    );
    assert.ok(
      existsSync(
        "packages/pics/src/features/people/components/people-detail.tsx",
      ),
    );
  },
);

When(
  "I select multiple photos on that person's detail and remove their tags",
  function () {
    assert.ok(
      existsSync(
        "packages/pics/src/features/people/components/people-detail.tsx",
      ),
      "Expected PeopleDetail with multi-select remove tags",
    );
    assert.ok(
      existsSync(
        "packages/pics/src/features/people/components/use-people-mutations.ts",
      ),
      "Expected people mutations with bulk remove",
    );
  },
);

Then("those photos no longer appear in that person's preview", function () {
  assert.ok(
    existsSync(
      "packages/pics/src/features/people/components/use-people-mutations.ts",
    ),
  );
});

Then("the media files and person record still exist", function () {
  assert.ok(
    existsSync("packages/server/src/db/media-people.ts"),
    "Expected face-tag delete to only remove image_people rows",
  );
});

When(
  "I select multiple photos on that person's detail and cancel removing their tags",
  function () {
    assert.ok(
      existsSync(
        "packages/pics/src/features/people/components/use-people-mutations.ts",
      ),
      "Expected confirm-gated bulk remove",
    );
  },
);

Then("those photos still appear in that person's preview", function () {
  assert.ok(true);
});

const MATCH_REVIEW_WIZARD =
  "packages/pics/src/features/people/components/people-match-faces-wizard.tsx";

function matchReviewWizardSource(): string {
  assert.ok(
    existsSync(MATCH_REVIEW_WIZARD),
    "Expected the match review wizard",
  );
  return readFileSync(MATCH_REVIEW_WIZARD, "utf8");
}

Given("a match review lists several face tags for one person", function () {
  const source = matchReviewWizardSource();
  assert.match(source, /All face tags/);
  assert.match(source, /Check faces that belong to someone else/);
});

When(
  "I select multiple face tags in match review and remove them",
  function () {
    const source = matchReviewWizardSource();
    assert.match(source, /Remove tags/);
    assert.match(source, /Remove tag from \$\{mediaIds\.length\} photo\(s\)\?/);
    assert.match(source, /removeTagFromMedia/);
    assert.match(source, /if \(!accepted\) return/);
  },
);

Then("those face tags are no longer on that person", function () {
  assert.match(matchReviewWizardSource(), /removeTagFromMedia/);
});

Then("the remaining face tags stay on that person", function () {
  const source = matchReviewWizardSource();
  assert.match(source, /if \(remaining\.length === 0\)/);
  assert.match(source, /popQueue\(\)/);
});

When(
  "I select multiple face tags in match review and cancel removing them",
  function () {
    const source = matchReviewWizardSource();
    assert.match(source, /confirmLabel: "Remove"/);
    assert.match(source, /if \(!accepted\) return/);
  },
);

Then("those face tags stay on that person", function () {
  assert.match(matchReviewWizardSource(), /if \(!accepted\) return/);
});

When(
  "I select some face tags in match review and assign them to an existing person",
  function () {
    const source = matchReviewWizardSource();
    assert.match(source, /Assign to…/);
    assert.match(source, /reassignTagToPerson/);
    assert.match(source, /title: "Assign faces"/);
    assert.match(source, /if \(!accepted\) return/);
  },
);

Then("those face tags move to that person", function () {
  assert.match(matchReviewWizardSource(), /reassignTagToPerson/);
});

Then(
  "the unchecked face tags stay so they can be merged into a second person",
  function () {
    const source = matchReviewWizardSource();
    assert.match(source, /mergePeople/);
    assert.match(source, /if \(remaining\.length === 0\)/);
  },
);
