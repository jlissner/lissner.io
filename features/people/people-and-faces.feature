Feature: People and face assignment
  As an authenticated user
  I want to manage people and link faces in photos
  So that search and browsing reflect who appears in each image

  Background:
    Given I am signed in

  Scenario: List people
    When I open the people page
    Then I see a list of people or an empty state

  Scenario: Create a person
    When I create a new person with a name
    Then that person appears in the people list

  Scenario: Rename a person
    Given a person exists
    When I change their display name
    Then the updated name is shown

  Scenario: Merge two people
    Given two distinct people exist
    When I merge one person into the other
    Then there is a single combined person record and media counts reflect the merge

  Scenario: Preview photos for a person
    Given a person has associated media
    When I view that person's detail
    Then I see thumbnails or previews for their photos

  # Gap fill from bug: remaining count used loaded page size, not photoCount
  Scenario: Person detail remaining count reflects total photo count
    Given a person has more photos than one preview page
    When I view that person's detail
    Then the remaining photo count is based on their total photos not the page size

  # Gap fill from bug: person selector ranked alphabetical includes-matches only
  Scenario: Person selector ranks name-token prefix matches before substring matches
    Given people named "Ed Kelly" and "Ellie" exist
    When I type "ell" in the person selector
    Then "Ellie" appears before "Ed Kelly" in the suggestions

  Scenario: Assign a face to an existing person from the viewer
    Given I have an image open in the media viewer with detected faces
    And people exist in the system
    When I assign a face region to an existing person using the person selector
    Then that assignment is saved and reflected when I reload faces for the item

  # Gap fill from bug: new face-tag person selector jumped to the top-left of the screen
  Scenario: New face tag person selector appears next to the tag
    Given I have an image open in the media viewer with detected faces
    When I draw a new face tag on the photo
    Then the person selector appears next to that face tag

  Scenario: Assign a face to a new person with a typed name
    Given I have an image open in the media viewer with detected faces
    When I type a new person's name in the person selector and assign the face
    Then a new person is created with the typed name
    And that assignment is saved and reflected when I reload faces for the item

  Scenario: Reassign a face to a new person with a typed name
    Given a face on media is linked to a person
    When I reassign that face to a new person by typing a name in the person selector
    Then a new person is created with the typed name
    And the face association updates to the new person

  Scenario: Tag a person as appearing in a video
    Given I have a video open in the media viewer
    And a person exists
    When I tag that person as appearing in the video using the person selector
    Then that person appears in the video's tagged people list

  Scenario: Tag a new person in a video with a typed name
    Given I have a video open in the media viewer
    When I type a new person's name in the person selector and tag the video
    Then a new person is created with the typed name
    And that person appears in the video's tagged people list

  Scenario: Remove or reassign a face link
    Given a face on media is linked to a person
    When I remove or reassign that link
    Then the face association updates accordingly

  Scenario: Mass remove face tags from person detail
    Given a person has associated media
    When I select multiple photos on that person's detail and remove their tags
    Then those photos no longer appear in that person's preview
    And the media files and person record still exist

  Scenario: Cancel mass remove face tags
    Given a person has associated media
    When I select multiple photos on that person's detail and cancel removing their tags
    Then those photos still appear in that person's preview

  Scenario: Bulk remove selected face tags during match review
    Given a match review lists several face tags for one person
    When I select multiple face tags in match review and remove them
    Then those face tags are no longer on that person
    And the remaining face tags stay on that person

  Scenario: Cancel bulk remove of face tags during match review
    Given a match review lists several face tags for one person
    When I select multiple face tags in match review and cancel removing them
    Then those face tags stay on that person

  Scenario: Assign selected face tags to an existing person during match review
    Given a match review lists several face tags for one person
    When I select some face tags in match review and assign them to an existing person
    Then those face tags move to that person
    And the unchecked face tags stay so they can be merged into a second person
