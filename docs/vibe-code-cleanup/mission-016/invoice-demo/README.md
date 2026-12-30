# Studio Day invoice demo

This is an isolated sample shop. Its example prices use integer cents and a flat 10% tax after discounts. It processes no real payments.

The download contains both revisions, a two-commit local Git bundle and the exact patch. Use Node.js 22 or newer. There are no packages to install.

```sh
node --test before/totals.test.mjs
node --test after/totals.test.mjs
git clone invoice-demo.bundle review
git -C review diff HEAD^ HEAD -- invoice.mjs
```

The first command should report two failed tests on discounted orders. The second should pass all four. To see the two receipts, serve the unzipped folder locally.

```sh
python3 -m http.server 8091 --bind 127.0.0.1
```

Open [before](http://127.0.0.1:8091/before/) and [after](http://127.0.0.1:8091/after/). The same $20 discount applies in both runs. Change the discount in either copy of `index.html` to try a different amount in cents, from 0 to 12000.
