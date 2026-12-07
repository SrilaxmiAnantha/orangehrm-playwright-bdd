@directory
Feature: Directory
  As an employee
  I want to look people up in the company directory
  So that I can find a colleague quickly

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: Find an employee in the directory
    Given an employee exists
    When I search the directory for that employee
    Then the directory shows a card for that employee
    And the results show "(1) Record Found"

  @regression
  Scenario: A typed name must be picked from the suggestions
    When I search the directory by typing a name without choosing a suggestion
    Then the directory name field shows "Invalid"
