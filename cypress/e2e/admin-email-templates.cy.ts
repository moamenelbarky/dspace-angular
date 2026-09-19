/**
 * The contents of this file are subject to the license and copyright
 * detailed in the LICENSE and NOTICE files at the root of the source
 * tree and available online at
 *
 * http://www.dspace.org/license/
 */
import { testA11y } from 'cypress/support/utils';

describe('Admin Email Templates Page', () => {
  const loginUrl = '/login';
  const emailTemplatesUrl = '/admin/email-templates';
  const adminEmailTemplatesComponentSelector = 'ds-admin-email-templates';
  const adminEmailTemplatesSelector = '.admin-email-templates';
  const templateListSelector = 'ds-email-template-list';
  const templateListItemSelector = `${templateListSelector} .list-group-item`;
  const templateEditSelector = 'ds-email-template-edit';
  const toggleButtonSelector = `${adminEmailTemplatesSelector} button[title*="Toggle"]`;
  const templateSubjectSelector = '#templateSubject';
  const previewSectionSelector = '.preview-section';
  const editorSectionSelector = '.editor-section';

  beforeEach(() => {
    // Login as Admin
    cy.visit(loginUrl);
    cy.env(['DSPACE_TEST_ADMIN_USER', 'DSPACE_TEST_ADMIN_PASSWORD']).then(
      ({ DSPACE_TEST_ADMIN_USER, DSPACE_TEST_ADMIN_PASSWORD }) => {
        cy.loginViaForm(DSPACE_TEST_ADMIN_USER, DSPACE_TEST_ADMIN_PASSWORD);
      },
    );
  });

  it('should navigate to email templates page and display template list', () => {
    cy.visit(emailTemplatesUrl);

    // Verify title and main elements
    cy.get(adminEmailTemplatesSelector).should('be.visible');
    cy.get(templateListSelector).should('be.visible');
    cy.get(templateEditSelector).should('be.visible');

    // Check accessibility of the main component
    testA11y(adminEmailTemplatesComponentSelector);
  });

  it('should toggle the sidebar list', () => {
    cy.visit(emailTemplatesUrl);

    // Sidebar should initially be visible
    cy.get(templateListSelector).should('be.visible');

    // Click toggle button
    cy.get(toggleButtonSelector).click();
    cy.get(templateListSelector).should('not.exist');

    // Click again to expand
    cy.get(toggleButtonSelector).click();
    cy.get(templateListSelector).should('be.visible');
  });

  it('should select template, view read-only subject, and switch editor modes', () => {
    cy.visit(emailTemplatesUrl);

    // Wait for list items if present
    cy.get(templateListItemSelector).first().click();

    // Subject input should be read-only
    cy.get(templateSubjectSelector).should('have.attr', 'readonly');

    // Switch to preview mode
    cy.contains('button', 'Preview').click();
    cy.get(previewSectionSelector).should('be.visible');

    // Switch back to write mode
    cy.contains('button', 'Write').click();
    cy.get(editorSectionSelector).should('be.visible');
  });
});
