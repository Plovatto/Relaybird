import { readdirSync, readFileSync } from 'node:fs';

const workflowsUrl = new URL('../../.github/workflows/', import.meta.url);
const readWorkflow = (file: string) => readFileSync(new URL(file, workflowsUrl), 'utf8');
const workflowFiles = readdirSync(workflowsUrl).filter((file) => file.endsWith('.yml'));
const autoMerge = readWorkflow('dependabot-auto-merge.yml');
const autoMergeLines = autoMerge.split('\n').map((line) => line.trim());

const SHA_PINNED = /@[0-9a-f]{40}$/;
const FETCH_METADATA_SHA = '25dd0e34f4fe68f24cc83900b1fe3fe149efef98';

describe('workflows', () => {
  it('SEG-19 every action in the workflows is pinned by SHA', () => {
    const references = workflowFiles.flatMap((file) =>
      readWorkflow(file)
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.startsWith('uses:') || line.startsWith('- uses:'))
        .map((line) => line.replace('- ', '').replace('uses:', '').trim())
        .filter((reference) => !reference.startsWith('./')),
    );

    expect(workflowFiles).toContain('dependabot-auto-merge.yml');
    expect(references.length).toBeGreaterThan(0);
    for (const reference of references) {
      expect(reference).toMatch(SHA_PINNED);
    }
  });
});

describe('dependabot auto-merge workflow', () => {
  it('SEG-19 triggers only on pull_request and grants no permissions at the top level', () => {
    expect(
      autoMergeLines.slice(autoMergeLines.indexOf('on:'), autoMergeLines.indexOf('on:') + 2),
    ).toEqual(['on:', 'pull_request:']);
    expect(autoMerge).not.toContain('pull_request_target');
    expect(autoMergeLines).toContain('permissions: {}');
  });

  it('SEG-19 runs only for pull requests opened and triggered by dependabot', () => {
    expect(autoMergeLines).toContain(
      "if: github.event.pull_request.user.login == 'dependabot[bot]' && github.actor == 'dependabot[bot]'",
    );
  });

  it('SEG-19 grants the job only contents write and pull-requests write', () => {
    const block = autoMerge.slice(autoMerge.indexOf('    permissions:\n'));
    const granted = block
      .slice(0, block.indexOf('    steps:'))
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.includes(': '));

    expect(granted).toEqual(['contents: write', 'pull-requests: write']);
  });

  it('SEG-19 reads the update type with fetch-metadata pinned to the reviewed SHA', () => {
    expect(autoMergeLines).toContain(`uses: dependabot/fetch-metadata@${FETCH_METADATA_SHA}`);
    expect(autoMergeLines).toContain('id: metadata');
  });

  it('SEG-19 enables auto-merge for patch and minor updates only', () => {
    expect(autoMergeLines).toContain(
      "if: steps.metadata.outputs.update-type == 'version-update:semver-patch' || steps.metadata.outputs.update-type == 'version-update:semver-minor'",
    );
    expect(autoMerge).not.toContain('semver-major');
  });

  it('SEG-19 merges with the exact merge subject and a merge commit', () => {
    expect(autoMergeLines).toContain(
      'gh pr merge --auto --merge --subject ":twisted_rightwards_arrows: merge: ${PR_TITLE} (#${PR_NUMBER})" "$PR_URL"',
    );
  });

  it('SEG-19 passes the title, number and url to the script only through env', () => {
    expect(autoMergeLines).toContain('PR_TITLE: ${{ github.event.pull_request.title }}');
    expect(autoMergeLines).toContain('PR_NUMBER: ${{ github.event.pull_request.number }}');
    expect(autoMergeLines).toContain('PR_URL: ${{ github.event.pull_request.html_url }}');

    const runLines = autoMergeLines.filter((line) => line.startsWith('gh pr merge'));

    expect(runLines).toHaveLength(1);
    expect(runLines[0]).not.toContain('${{');
  });
});
