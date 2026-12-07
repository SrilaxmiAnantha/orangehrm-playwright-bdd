@myinfo
Feature: My Info
  As an employee
  I want to see and update my own personal details
  So that HR has correct information about me

  Each scenario logs in as a brand-new employee created for it,
  so the shared admin account's data is never changed.

  Background:
    Given an employee with an ESS login exists
    And I log in as that employee

  @smoke @regression
  Scenario: Employee views their own profile
    Then the top bar shows that employee's name
    When I open the "My Info" menu
    Then my personal details show my name
    And I see these profile tabs:
      | tab                |
      | Personal Details   |
      | Contact Details    |
      | Emergency Contacts |
      | Job                |
      | Qualifications     |

  @regression
  Scenario: Employee updates their own personal details
    When I open the "My Info" menu
    And I update the personal details:
      | field       | value  |
      | Middle Name | Edited |
      | Gender      | Female |
    Then I see the success message "Successfully Updated"
    And after reloading, the personal details show:
      | field       | value  |
      | Middle Name | Edited |
      | Gender      | Female |
