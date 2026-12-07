@login
Feature: Login
  As an OrangeHRM user
  I want to log in with my credentials
  So that only authorised people can use the system

  Background:
    Given I open the login page

  @smoke @regression
  Scenario: Admin logs in with valid credentials
    When I log in with the admin credentials
    Then I am taken to the dashboard
    And the page title is "Dashboard"

  @regression
  Scenario Outline: Login is rejected for invalid credentials (<case>)
    When I log in with username "<username>" and password "<password>"
    Then I see the login error "Invalid credentials"
    And I see the login page

    Examples:
      | case             | username     | password       |
      | wrong password   | Admin        | wrong-password |
      | unknown username | unknown-user | admin123       |
      | both wrong       | unknown-user | wrong-password |

  @regression
  Scenario: Username and password are required
    When I log in with username "" and password ""
    Then I see these login validation messages:
      | field    | message  |
      | Username | Required |
      | Password | Required |

  @regression
  Scenario Outline: A single missing field is reported (<field>)
    When I log in with username "<username>" and password "<password>"
    Then the login field "<field>" shows "Required"

    Examples:
      | field    | username | password |
      | Username |          | admin123 |
      | Password | Admin    |          |
