import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDictionaryCategorySections,
  buildDynamicVlibrasStudyModule,
  formatVlibrasEntry,
  parseVlibrasTrie,
  pickDailyVlibrasEntry,
  queryVlibrasCatalog,
  type VlibrasTrieNode,
} from './vlibrasCatalog';
import { classifyDictionaryCategory } from './dictionaryCategories';

const SAMPLE_TRIE: { root: VlibrasTrieNode } = {
  root: {
    children: {
      O: {
        children: {
          L: {
            children: {
              Á: { end: true },
            },
          },
        },
      },
      C: {
        children: {
          L: {
            children: {
              A: {
                children: {
                  R: {
                    children: {
                      O: {
                        end: true,
                        children: {
                          '&': {
                            children: {
                              A: {
                                children: {
                                  F: {
                                    children: {
                                      I: { end: true },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      E: {
        children: {
          S: {
            children: {
              C: {
                children: {
                  O: {
                    children: {
                      L: {
                        children: {
                          A: { end: true },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

test('parseVlibrasTrie extracts all leaf glosses cleanly', () => {
  const words = parseVlibrasTrie(SAMPLE_TRIE);
  assert.deepEqual(words.sort(), ['CLARO', 'CLARO&AFI', 'ESCOLA', 'OLÁ']);
});

test('formatVlibrasEntry formats simple, compound, contextual, and inflected glosses', () => {
  const simple = formatVlibrasEntry('OLÁ');
  assert.equal(simple.hasCuratedGuide, true);
  assert.equal(simple.word, 'Olá');
  assert.equal(simple.initialLetter, 'O');
  assert.equal(simple.dictionaryCategory, 'cumprimentos');

  const contextual = formatVlibrasEntry('CLARO&AFIRMAÇÃO');
  assert.equal(contextual.kind, 'contextual');
  assert.equal(contextual.word, 'Claro');
  assert.equal(contextual.senseTag, 'Afirmação');
  assert.equal(contextual.level, 'avancado');

  const compound = formatVlibrasEntry('MEIO_DIA');
  assert.equal(compound.kind, 'compound');
  assert.equal(compound.word, 'Meio dia');
  assert.equal(compound.level, 'intermediario');

  const advancedCompound = formatVlibrasEntry('CLAREAMENTO_DENTAL');
  assert.equal(advancedCompound.kind, 'compound');
  assert.equal(advancedCompound.level, 'avancado');

  const inflected = formatVlibrasEntry('1S_AJUDAR_2S');
  assert.equal(inflected.kind, 'inflected');
  assert.equal(inflected.initialLetter, '0-9');
  assert.equal(inflected.senseTag, 'Verbo direcional');
});

test('classifyDictionaryCategory assigns alphabet, cardinals, ordinals, greetings, foods, colors and excludes homographs', () => {
  assert.equal(classifyDictionaryCategory('A'), 'alfabeto');
  assert.equal(classifyDictionaryCategory('Ç'), 'alfabeto');

  assert.equal(classifyDictionaryCategory('1'), 'numeros-cardinais');
  assert.equal(classifyDictionaryCategory('DOIS'), 'numeros-cardinais');
  assert.equal(classifyDictionaryCategory('CEM'), 'numeros-cardinais');
  assert.notEqual(classifyDictionaryCategory('DOIS_PONTOS'), 'numeros-cardinais');

  assert.equal(classifyDictionaryCategory('PRIMEIRO'), 'numeros-ordinais');
  assert.equal(classifyDictionaryCategory('SEGUNDO&ORDINAL'), 'numeros-ordinais');
  assert.equal(classifyDictionaryCategory('DÉCIMO'), 'numeros-ordinais');
  assert.equal(classifyDictionaryCategory('SEGUNDA_FEIRA'), 'tempo');
  assert.equal(classifyDictionaryCategory('QUARTO&CÔMODO'), 'lugares');

  assert.equal(classifyDictionaryCategory('OLÁ'), 'cumprimentos');
  assert.equal(classifyDictionaryCategory('BOM_DIA'), 'cumprimentos');
  assert.equal(classifyDictionaryCategory('OBRIGADO'), 'cumprimentos');

  assert.equal(classifyDictionaryCategory('ARROZ'), 'comidas');
  assert.equal(classifyDictionaryCategory('FEIJÃO'), 'comidas');
  assert.equal(classifyDictionaryCategory('PÃO'), 'comidas');
  assert.equal(classifyDictionaryCategory('ÁGUA'), 'comidas');
  assert.equal(classifyDictionaryCategory('COCO'), 'comidas');
  assert.equal(classifyDictionaryCategory('LARANJA&FRUTA'), 'comidas');
  assert.equal(classifyDictionaryCategory('COCÔ'), 'higiene');
  assert.equal(classifyDictionaryCategory('BANHO'), 'higiene');
  assert.equal(classifyDictionaryCategory('AZUL'), 'cores');
  assert.equal(classifyDictionaryCategory('LARANJA&COR'), 'cores');
});

test('queryVlibrasCatalog searches accent-insensitively, filters by category and orders numerals/letters', () => {
  const entries = [
    'C',
    'A',
    'Ç',
    'B',
    'DEZ',
    '2',
    '1',
    'DÉCIMO',
    'PRIMEIRO',
    'SEGUNDO&ORDINAL',
    'OLÁ',
    'ARROZ',
    'ESCOLA',
    'HOSPITAL',
    'CLARO&AFIRMAÇÃO',
    'CLAREAMENTO_DENTAL',
    'SAÚDE',
  ].map(formatVlibrasEntry);

  const searchRes = queryVlibrasCatalog(entries, { q: 'saude' });
  assert.equal(searchRes.filteredCount, 1);
  assert.equal(searchRes.items[0].gloss, 'SAÚDE');

  const pageRes = queryVlibrasCatalog(entries, { page: 2, limit: 2 });
  assert.equal(pageRes.totalPages, 9);
  assert.equal(pageRes.items.length, 2);

  const alphaRes = queryVlibrasCatalog(entries, { category: 'alfabeto' });
  assert.deepEqual(
    alphaRes.items.map((i) => i.gloss),
    ['A', 'B', 'C', 'Ç']
  );

  const cardinalRes = queryVlibrasCatalog(entries, { category: 'numeros-cardinais' });
  assert.deepEqual(
    cardinalRes.items.map((i) => i.gloss),
    ['1', '2', 'DEZ']
  );

  const ordinalRes = queryVlibrasCatalog(entries, { category: 'numeros-ordinais' });
  assert.deepEqual(
    ordinalRes.items.map((i) => i.gloss),
    ['PRIMEIRO', 'SEGUNDO&ORDINAL', 'DÉCIMO']
  );
});

test('buildDictionaryCategorySections groups related signs in defined category order', () => {
  const entries = [
    'ARROZ',
    'FEIJÃO',
    'PRIMEIRO',
    'SEGUNDO&ORDINAL',
    'OLÁ',
    'OBRIGADO',
    'A',
    'B',
    '1',
    '2',
  ].map(formatVlibrasEntry);

  const grouped = buildDictionaryCategorySections(entries, { previewLimit: 4 });
  assert.equal(grouped.totalCatalogCount, entries.length);
  assert.deepEqual(
    grouped.sections.map((s) => s.id),
    ['alfabeto', 'numeros-cardinais', 'numeros-ordinais', 'cumprimentos', 'comidas']
  );
  assert.equal(grouped.sections[0].totalCount, 2);
  assert.equal(grouped.sections[4].totalCount, 2);
});

test('pickDailyVlibrasEntry and buildDynamicVlibrasStudyModule build deterministic sessions', () => {
  const entries = [
    'ESCOLA',
    'HOSPITAL',
    'MÚSICA',
    'CARRO',
    'INTERNET',
    'PROFESSOR',
    'SAÚDE',
    'TRABALHAR',
  ].map(formatVlibrasEntry);

  const dailyA = pickDailyVlibrasEntry(entries, '2026-11-19');
  const dailyB = pickDailyVlibrasEntry(entries, '2026-11-19');
  assert.equal(dailyA.gloss, dailyB.gloss);

  const built = buildDynamicVlibrasStudyModule(entries, {
    level: 'iniciante',
    seed: 'test-seed',
    count: 4,
  });
  assert.equal(built.signs.length, 4);
  assert.equal(built.module.quizzes.length, 4);
  for (const quiz of built.module.quizzes) {
    assert.equal(quiz.options.length, 4);
    assert.ok(quiz.options.includes(quiz.correctAnswer));
  }
});
