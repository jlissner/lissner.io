Feature: Admin tools beyond duplicate detection
  As an admin user
  I want to manage access, inspect data, and maintain backups
  So that the deployment stays secure and operable

  Background:
    Given I am signed in as an admin

  Scenario: List database backups
    When I request the list of database backups from S3
    Then I see available backup objects with metadata needed to choose one

  Scenario: Restore database from a backup
    Given a valid backup key is selected
    When I confirm database restore
    Then the application uses the restored database or reports a blocking error

  Scenario: Repair thumbnails
    When I trigger thumbnail repair for the library
    Then the system reports how many thumbnails were fixed or skipped

  Scenario: Data explorer browse tables
    Given data explorer is available
    When I list tables and open rows for a table
    Then I can inspect schema-aligned data subject to admin permissions

  # Bug: Postgres integer columns were edited as text
  Scenario: Data explorer treats integer columns as numbers
    Given data explorer is available
    When I edit an integer column
    Then the value is written as a number

  # Bug: placeholder cleanup deleted people with no confirm
  Scenario: Placeholder cleanup asks for confirmation
    When I choose delete untagged placeholders
    Then I must confirm before any placeholder people are deleted
