@pim
Feature: PIM - employee management
  As an HR admin
  I want to add, find, edit and delete employees
  So that employee records stay up to date

  Every scenario works only on employees it creates itself (unique names),
  because the demo site is shared with other people.

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: Add a new employee and find it by name
    When I add a new employee with a unique name
    Then the profile shows the new employee's name
    When I search the employee list for that employee
    Then the employee appears in the results
    And the results show "(1) Record Found"

  @regression
  Scenario: Edit an employee's personal details
    Given an employee exists
    When I open that employee's personal details
    And I update the personal details:
      | field       | value      |
      | Middle Name | Edited     |
      | Other Id    | QA-OTHER-1 |
    Then I see the success message "Successfully Updated"
    And after reloading, the personal details show:
      | field       | value      |
      | Middle Name | Edited     |
      | Other Id    | QA-OTHER-1 |

  @regression
  Scenario: Delete an employee
    Given an employee exists
    When I delete that employee from the employee list
    Then I see the success message "Successfully Deleted"
    When I search the employee list for that employee
    Then the results show "No Records Found"

  @regression
  Scenario: First and last name are required
    When I try to save a new employee without a name
    Then the employee name fields show these messages:
      | field      | message  |
      | First Name | Required |
      | Last Name  | Required |
