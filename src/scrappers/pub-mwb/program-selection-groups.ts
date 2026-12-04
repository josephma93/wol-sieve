import { logger, CONSTANTS } from '../../kernel/index.js';
import { Cheerio, CheerioAPI } from 'cheerio';
import { assertSelectionIs } from '../../data-extraction/dom-validation.js';
import type { CheerioSelection } from '../../data-extraction/generic.js';

const log = logger.child({ ...logger.bindings(), label: 'program-selection-groups' });

interface GodsTreasuresSelections {
	treasuresTalk: CheerioSelection;
	spiritualGems: CheerioSelection;
	bibleRead: CheerioSelection;
}

interface ChristianLivingSelections {
	christianLiving: CheerioSelection;
	bibleStudy: CheerioSelection;
}

interface FieldMinistrySelection {
	fieldMinistry: CheerioSelection;
}

interface RelevantProgramGroupSelections {
	introduction: CheerioSelection;
	songs: CheerioSelection;
	startingSong: CheerioSelection;
	treasuresTalk: CheerioSelection;
	spiritualGems: CheerioSelection;
	bibleRead: CheerioSelection;
	fieldMinistry: CheerioSelection;
	middleSong: CheerioSelection;
	christianLiving: CheerioSelection;
	bibleStudy: CheerioSelection;
	closingSong: CheerioSelection;
}

interface FieldMinistryHeadlineSelections {
	fieldMinistryHeadline: CheerioSelection;
	christianLivingHeadline: CheerioSelection;
}

/**
 * Validate the number of headline elements for Field Ministry and Christian Living.
 * @param fieldMinistryHeadline The selection for Field Ministry.
 * @param christianLivingHeadline The selection for Christian Living.
 * @throws {Error} If the number of headline elements is not as expected.
 */
function assertHeadlineDOMStructure(
	fieldMinistryHeadline: CheerioSelection,
	christianLivingHeadline: CheerioSelection,
) {
	if (fieldMinistryHeadline.find('> h2').length !== 1 || christianLivingHeadline.find('> h2').length !== 1) {
		const msg = 'Unexpected number of elements for field ministry and christian living.';
		log.error(msg);
		throw new Error(msg);
	}
}

function assertIsH3(selection: CheerioSelection) {
	return assertSelectionIs(selection, 'h3');
}

/**
 * Retrieve and validate the songs (middle and final).
 * @param $ The cheerio instance.
 * @returns The selections.
 * @throws {Error} If the DOM structure is not as expected.
 */
export function getAndValidateSongSelections($: CheerioAPI): {
	songs: CheerioSelection;
	startingSong: CheerioSelection;
	middleSong: CheerioSelection;
	closingSong: CheerioSelection;
} {
	const startingSong = $(CONSTANTS.PUB_MWB_CSS_SELECTOR_STARTING_SONG);
	const paragraphLayout = startingSong.is('p');
	const middleSong = paragraphLayout
		? $(CONSTANTS.PUB_MWB_CSS_SELECTOR_CHRISTIAN_LIVING_HEADLINE).next()
		: $(CONSTANTS.PUB_MWB_CSS_SELECTOR_MIDDLE_SONG);
	const closingSong = paragraphLayout
		? startingSong.parent().children().last()
		: $(CONSTANTS.PUB_MWB_CSS_SELECTOR_FINAL_SONG);
	for (const song of [startingSong, middleSong, closingSong]) {
		assertSelectionIs(song, paragraphLayout ? 'p' : 'h3');
	}
	const songs = $([startingSong[0], middleSong[0], closingSong[0]]);
	return { songs, startingSong, middleSong, closingSong };
}

/**
 * Retrieve and validate the Treasures Talk and subsequent elements.
 * @param $ The cheerio instance.
 * @param fieldMinistryHeadline The field ministry headline element.
 * @returns The treasures talk and related elements.
 * @throws {Error} If the DOM structure is not as expected.
 */
function getAndValidateGodsTreasuresSelections(
	$: CheerioAPI,
	fieldMinistryHeadline: Cheerio<any>,
): GodsTreasuresSelections {
	const paragraphLayout = $(CONSTANTS.PUB_MWB_CSS_SELECTOR_STARTING_SONG).is('p');
	const treasuresHeading = $('.bodyTxt > .dc-icon--gem').nextAll('h3').first();
	const treasuresTalk = paragraphLayout
		? $('.bodyTxt > .dc-icon--gem').nextUntil(treasuresHeading.next().next())
		: $(CONSTANTS.PUB_MWB_CSS_SELECTOR_TREASURES_TALK);
	const points2and3 = (paragraphLayout ? treasuresHeading.next() : treasuresTalk).nextUntil(fieldMinistryHeadline);
	if (points2and3.length !== 4) {
		const msg = `Unexpected number of elements for points 2 and 3. Expected 4, got ${points2and3.length}`;
		log.error(msg);
		throw new Error(msg);
	}
	const spiritualGems = points2and3.slice(0, 2);
	const bibleRead = points2and3.slice(2, 4);
	return { treasuresTalk, spiritualGems, bibleRead };
}

/**
 * Allows easier creation of gods treasures selections.
 * @param $ The cheerio instance.
 * @returns The gods treasures selections.
 */
export function buildGodsTreasuresSelections($: CheerioAPI): GodsTreasuresSelections {
	const { fieldMinistryHeadline } = buildAndValidateHeadlineSelections($);
	return getAndValidateGodsTreasuresSelections($, fieldMinistryHeadline);
}

/**
 * Retrieve and validate the Christian Living section.
 * @param middleSong The middle song element.
 * @param closingSong The final song element.
 * @returns The Christian Living section and the Bible study headline.
 * @throws {Error} If the DOM structure is not as expected.
 */
function getAndValidateChristianLivingSelections(
	middleSong: CheerioSelection,
	closingSong: CheerioSelection,
): ChristianLivingSelections {
	const bibleStudyHeadline = closingSong.is('p')
		? closingSong.prevAll('h3').eq(1)
		: closingSong.prevAll('h3').first();
	assertIsH3(bibleStudyHeadline);
	const christianLiving = middleSong.nextUntil(bibleStudyHeadline);
	const bibleStudySiblings = (closingSong.is('p') ? closingSong.prev() : closingSong).prevUntil(bibleStudyHeadline);
	const bibleStudy = bibleStudySiblings.add(bibleStudyHeadline);
	return { christianLiving, bibleStudy };
}

/**
 * Allows easier creation of christian living selections.
 * @param $ The cheerio instance.
 * @returns The Christian Living selections.
 */
export function buildChristianLivingSelections($: CheerioAPI): ChristianLivingSelections {
	const { middleSong, closingSong } = getAndValidateSongSelections($);
	return getAndValidateChristianLivingSelections(middleSong, closingSong);
}

/**
 * Build the field ministry group selection.
 * @param fieldMinistryHeadline The field ministry headline element.
 * @param christianLivingHeadline The christian living headline element.
 * @returns The field ministry selection.
 */
function getAndValidateFieldMinistrySelection(
	fieldMinistryHeadline: CheerioSelection,
	christianLivingHeadline: Cheerio<any>,
): FieldMinistrySelection {
	return {
		fieldMinistry: fieldMinistryHeadline.nextUntil(christianLivingHeadline),
	};
}

/**
 * Allows easier creation of field ministry selections.
 * @param $ The cheerio instance.
 * @returns The field ministry selection.
 */
export function buildFieldMinistrySelections($: CheerioAPI): FieldMinistrySelection {
	const { fieldMinistryHeadline, christianLivingHeadline } = buildAndValidateHeadlineSelections($);
	return getAndValidateFieldMinistrySelection(fieldMinistryHeadline, christianLivingHeadline);
}

/**
 * Build and validate the headlines.
 * @param $ The cheerio instance.
 * @returns The field ministry and christian living headline selections.
 * @throws {Error} If the DOM structure is not as expected.
 */
function buildAndValidateHeadlineSelections($: CheerioAPI): FieldMinistryHeadlineSelections {
	const fieldMinistryHeadline = $(CONSTANTS.PUB_MWB_CSS_SELECTOR_FIELD_MINISTRY_HEADLINE);
	const christianLivingHeadline = $(CONSTANTS.PUB_MWB_CSS_SELECTOR_CHRISTIAN_LIVING_HEADLINE);
	assertHeadlineDOMStructure(fieldMinistryHeadline, christianLivingHeadline);
	return { fieldMinistryHeadline, christianLivingHeadline };
}

/**
 * Build the final program group selections object.
 * @param $ The cheerio instance.
 * @returns Object containing all the relevant program group selections.
 * @throws {Error} If the DOM structure is not as expected.
 */
export function buildRelevantProgramGroupSelections($: CheerioAPI): RelevantProgramGroupSelections {
	const { fieldMinistryHeadline, christianLivingHeadline } = buildAndValidateHeadlineSelections($);
	const { songs, startingSong, middleSong, closingSong } = getAndValidateSongSelections($);
	const { treasuresTalk, spiritualGems, bibleRead } = getAndValidateGodsTreasuresSelections($, fieldMinistryHeadline);
	const { fieldMinistry } = getAndValidateFieldMinistrySelection(fieldMinistryHeadline, christianLivingHeadline);
	const { christianLiving, bibleStudy } = getAndValidateChristianLivingSelections(middleSong, closingSong);

	return {
		introduction: $(CONSTANTS.PUB_MWB_CSS_SELECTOR_INTRODUCTION),
		songs,
		startingSong,
		treasuresTalk,
		spiritualGems,
		bibleRead,
		fieldMinistry,
		middleSong,
		christianLiving,
		bibleStudy,
		closingSong,
	};
}
