import assert from 'node:assert/strict';

export default (test) => {
  test('the field shows and saves its value', async ({ field, press, fill, see, save, eval: run }) => {
    await field('stars', { value: '2', props: { max: 5 } });
    await see('2 / 5');
    await run(() => document.querySelector('#f-stars').focus());
    await press('ArrowRight');
    await see('3 / 5');
    assert.equal((await save()).stars, '3');
    await field('stars', { value: '', props: { max: 10 } });
    await fill('#f-stars', 7);
    await see('7 / 10');
  });

  test('the page thanks and goes to About', async ({ page, answer, click, see, requests }) => {
    answer('POST /thanks', { message: 'Thank you' });
    answer('GET /about', { name: 'Stars' });
    await page('ratings', { data: { average: 3.5, max: 5 } });
    await click('.stars-page button:nth-of-type(2)');
    await see('Thank you');
    assert.deepEqual(requests()[0].body, { stars: 5 });
    await click('.stars-page a');
    await see('Plugin: Stars');
  });

  test('the page shows an error', async ({ page, answer, click, see }) => {
    answer('POST /thanks', { message: 'Not now' }, 403);
    await page('ratings', { data: { average: 0, max: 5 } });
    await click('.stars-page button:nth-of-type(2)');
    await see('Not now');
  });
};
