import { load } from 'cheerio';
import { describe, expect, it } from 'vitest';
import { buildRelevantProgramGroupSelections, getAndValidateSongSelections } from './program-selection-groups.js';
import { extractBibleStudy, extractTreasuresTalkV2 } from './pub-mwb.js';

// The 2027 program stencil places the songs and treasures talk in separate siblings.
const paragraphProgram = `
<div class="bodyTxt">
  <p id="p3"><a>Song 83</a></p>
  <div class="dc-icon--gem"><h2>Treasures</h2></div>
  <div id="f1"><img src="image.jpg" alt="Image"></div>
  <h3>1. Talk</h3><div><div><p>(10 min.)</p></div><p>First point.</p><p>Second point.</p></div>
  <h3>2. Gems</h3><div>Gems content</div>
  <h3>3. Reading</h3><div>Reading content</div>
  <div class="dc-icon--wheat"><h2>Ministry</h2></div>
  <h3>4. Assignment</h3><div><p>(3 min.) Assignment.</p></div>
  <div class="dc-icon--sheep"><h2>Living</h2></div>
  <p><a>Song 2</a></p>
  <h3>5. Living</h3><div><p>(15 min.) Living content.</p></div>
  <h3>6. Study</h3><div><p>(30 min.) Study content.</p></div>
  <h3>Concluding Comments (3 min.)</h3>
  <p><a>Song 164</a></p>
</div>`;

describe('program selection groups', () => {
	it('selects paragraph-layout songs and section boundaries in source order', () => {
		const $ = load(paragraphProgram);
		const groups = buildRelevantProgramGroupSelections($);
		expect(groups.songs.map((_, element) => $(element).text()).get()).toEqual(['Song 83', 'Song 2', 'Song 164']);
		expect(groups.christianLiving.filter('h3').text()).toBe('5. Living');
		expect(groups.bibleStudy.map((_, element) => $(element).text()).get()).toEqual([
			'6. Study',
			'(30 min.) Study content.',
		]);
		expect(groups.spiritualGems.first().text()).toBe('2. Gems');
		expect(groups.bibleRead.first().text()).toBe('3. Reading');
	});

	it('rejects a missing middle song paragraph', () => {
		const $ = load(paragraphProgram.replace('<p><a>Song 2</a></p>', ''));
		expect(() => getAndValidateSongSelections($)).toThrow();
	});

	it('extracts the separate treasures siblings and Bible study without including concluding comments', async () => {
		const talk = await extractTreasuresTalkV2({ html: paragraphProgram });
		expect(talk.heading).toBe('Talk');
		expect(talk.timeBox).toBe(10);
		expect(talk.content.map((item) => item.kind)).toEqual(['illustration', 'point', 'point']);
		expect(extractBibleStudy({ html: paragraphProgram })).toMatchObject({
			headline: 'Study',
			timeBox: 30,
			contents: 'Study content.',
		});
	});
});
