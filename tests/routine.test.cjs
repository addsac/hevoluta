// Run with node --test tests/routine.test.cjs, including on Node 18.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');
const ts = require('typescript');

// Compile only this dependency-free module, without installing a global TypeScript loader.
const filename = require.resolve('../lib/routine.ts');
const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
  fileName: filename,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
});
const routine = {};
compileFunction(outputText, ['exports'], { filename })(routine);
const { parseRoutine, planRoutine, routineReceipt, variantGid } = routine;

const eyes = '51183821947219';
const mask = '56066683994451';
const hidden = 'nextjs-frontend-hidden';
const example = new URL(
  'https://www.hevoluta.com/aggiungi-routine?items=51183821947219:12,56066683994451:4&request_id=prova-001'
).searchParams;

function variant(id, overrides = {}) {
  return {
    id: variantGid(id),
    title: 'Default Title',
    product: { title: id === eyes ? 'Reset Eyes' : 'Lift Up Mask', tags: [] },
    availableForSale: true,
    currentlyNotInStock: false,
    quantityAvailable: 91,
    quantityRule: { minimum: 1, maximum: null, increment: 1 },
    ...overrides
  };
}

function line(id, quantity) {
  return { id: `line-${id}`, merchandise: { id: variantGid(id) }, quantity };
}

test('the guide link adds 16 packs to an empty cart', () => {
  const { requestId, items } = parseRoutine(example.get('items'), example.get('request_id'));
  assert.equal(requestId, 'prova-001');
  assert.deepEqual(items, [
    { id: eyes, quantity: 12 },
    { id: mask, quantity: 4 }
  ]);
  // Match by variant ID, independently of the order returned by Shopify.
  const plan = planRoutine(items, [variant(mask), variant(eyes)], [], hidden);
  assert.deepEqual(
    plan.map((p) => [p.title, p.add, p.lineId]),
    [
      ['Reset Eyes', 12, undefined],
      ['Lift Up Mask', 4, undefined]
    ]
  );
  assert.equal(
    plan.reduce((total, p) => total + p.add, 0),
    16
  );
});

test('repeated variants target one existing line and leave unrelated items alone', () => {
  const { items } = parseRoutine(`${eyes}:2,${mask}:4,${eyes}:10`, 'new_1');
  const existing = [line('333', 1), line(eyes, 2)];
  const plan = planRoutine(items, [variant(eyes), variant(mask)], existing, hidden);
  assert.deepEqual(
    plan.map((p) => [p.id, p.before, p.before + p.add, p.lineId]),
    [
      [eyes, 2, 14, `line-${eyes}`],
      [mask, 0, 4, undefined]
    ]
  );
  const result = routineReceipt(plan, [line('333', 1), line(eyes, 14), line(mask, 4)]);
  assert.deepEqual(result.lines, [
    { id: eyes, title: 'Reset Eyes', requested: 12, added: 12 },
    { id: mask, title: 'Lift Up Mask', requested: 4, added: 4 }
  ]);
});

test('split cart lines share the stock limit without adding the second line twice', () => {
  const second = { ...line(eyes, 3), id: 'second' };
  const plan = planRoutine(
    [{ id: eyes, quantity: 12 }],
    [variant(eyes, { quantityAvailable: 10 })],
    [line(eyes, 2), second],
    hidden
  );
  assert.equal(plan[0].before, 5);
  assert.equal(plan[0].lineQuantity + plan[0].add, 7);
  assert.equal(routineReceipt(plan, [line(eyes, 7), second]).lines[0].added, 5);
});

test('variant IDs retain all digits up to the unsigned 64-bit limit', () => {
  const id = '18446744073709551615';
  const { items } = parseRoutine(`${id}:2147483647`, 'x'.repeat(128));
  assert.deepEqual(items, [{ id, quantity: 2147483647 }]);
  assert.equal(variantGid(items[0].id), `gid://shopify/ProductVariant/${id}`);
  assert.equal(parseRoutine('18446744073709551616:1', 'x'), null);
});

test('rejects malformed, non-positive, oversized or overflowing items as a whole', () => {
  for (const items of [
    undefined,
    null,
    ['1:2'],
    '',
    '1',
    '1:',
    ':1',
    'a:1',
    '0:1',
    '-1:1',
    '01:1',
    '1:0',
    '1:-1',
    '1:1.2',
    '1:1e2',
    '1:1:2',
    '1:1,',
    '1:1,2:0',
    '1:1, 2:2',
    '1:2147483648',
    '1:2147483647,1:1',
    '1'.repeat(4097),
    Array(101).fill('1:1').join(',')
  ]) {
    assert.equal(parseRoutine(items, 'valid'), null, String(items));
  }
  assert.deepEqual(parseRoutine(Array(100).fill('1:1').join(','), 'valid').items, [
    { id: '1', quantity: 100 }
  ]);
});

test('rejects absent, ambiguous and unsafe request IDs', () => {
  for (const id of [undefined, null, '', ['a', 'b'], 123, 'test id', 'a/b', 'x'.repeat(129)]) {
    assert.equal(parseRoutine('1:2', id), null, String(id));
  }
});

test('only stock left after existing quantities can be added, even if stock fell', () => {
  const items = [{ id: eyes, quantity: 12 }];
  const variants = [variant(eyes, { quantityAvailable: 5 })];
  const plan = planRoutine(items, variants, [line(eyes, 2)], hidden);
  assert.equal(plan[0].add, 3);
  assert.equal(planRoutine(items, variants, [line(eyes, 7)], hidden)[0].add, 0);
  assert.deepEqual(routineReceipt(plan, [line(eyes, 5)]).lines, [
    {
      id: eyes,
      title: 'Reset Eyes',
      requested: 12,
      added: 3,
      reason: 'Disponibilità insufficiente.'
    }
  ]);
});

test('invalid, hidden and sold-out variants produce individual reasons alongside successful items', () => {
  const items = ['666', '777', '444', '888', '999', mask].map((id) => ({ id, quantity: 1 }));
  const variants = [
    null,
    variant('777', { product: { title: 'Hidden', tags: [hidden] } }),
    variant('444', { quantityAvailable: 0 }),
    variant('888', { availableForSale: false }),
    variant('999', { currentlyNotInStock: true }),
    variant(mask, { title: '30 ml', quantityAvailable: null })
  ];
  const plan = planRoutine(items, variants, [], hidden);
  assert.deepEqual(
    plan.map((p) => p.add),
    [0, 0, 0, 0, 0, 1]
  );
  const { lines } = routineReceipt(plan, [line(mask, 1)]);
  assert.deepEqual(
    lines.map((p) => p.reason),
    [
      'Prodotto non trovato nel catalogo.',
      'Prodotto non trovato nel catalogo.',
      'Prodotto esaurito.',
      'Prodotto esaurito.',
      'Prodotto esaurito.',
      undefined
    ]
  );
  assert.equal(lines[5].title, 'Lift Up Mask · 30 ml');
});

test('purchase minimum, maximum and increment apply to the resulting quantity', () => {
  const quantityRule = { minimum: 4, maximum: 10, increment: 2 };
  const variants = [variant(eyes, { quantityRule })];
  for (const [before, quantity, expected] of [
    [0, 3, 0],
    [4, 3, 2],
    [4, 12, 6],
    [10, 4, 0]
  ]) {
    const [plan] = planRoutine(
      [{ id: eyes, quantity }],
      variants,
      before ? [line(eyes, before)] : [],
      hidden
    );
    assert.equal(plan.add, expected);
    assert.equal(plan.reason, 'Quantità limitata dalle regole di acquisto.');
  }
});

test('receipt reports the actual increase Shopify confirmed, bounded by the request', () => {
  const plan = planRoutine([{ id: eyes, quantity: 12 }], [variant(eyes)], [line(eyes, 2)], hidden);
  for (const [after, added] of [
    [1, 0],
    [2, 0],
    [5, 3],
    [16, 12]
  ]) {
    const { lines } = routineReceipt(plan, [line(eyes, after), line('333', 20)]);
    assert.equal(lines[0].added, added);
    assert.equal(lines[0].reason, added < 12 ? 'Quantità non confermata da Shopify.' : undefined);
  }
});
