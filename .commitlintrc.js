// .commitlintrc.js
// Enforces Conventional Commits: https://www.conventionalcommits.org/
//
// Valid formats:
//   feat(user-service): add password reset endpoint
//   fix(api-gateway): handle upstream timeout gracefully
//   chore(deps): bump express to 4.18.3
//   docs: update README with Docker Compose instructions
//   ci: add Trivy scan step to GitHub Actions
//
// WHY this matters for your AKS project:
//   Phase 5 GitHub Actions reads commit messages to:
//   - Determine whether to bump major/minor/patch version (semantic-release)
//   - Auto-generate CHANGELOG.md
//   - Skip CI with [skip ci] in commit body

module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Allowed types
    'type-enum': [
      2, 'always',
      ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'chore', 'ci', 'revert', 'build'],
    ],
    // Allowed scopes — add your service names here
    'scope-enum': [
      1, 'always',
      ['api-gateway', 'user-service', 'product-service', 'deps', 'docker', 'k8s', 'helm', 'terraform', 'ci', 'docs'],
    ],
    'subject-case':     [2, 'never', ['start-case', 'pascal-case', 'upper-case']],
    'subject-max-length': [2, 'always', 100],
    'body-max-line-length': [2, 'always', 200],
  },
};
