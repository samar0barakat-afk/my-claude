# Profit calculator guide

## Only the yellow cells are inputs
File: drafts/حاسبة_الربح.xlsx. Blue numbers in yellow cells are inputs; everything else is a formula.

## The inputs are in SAR unless marked
Price, product cost, shipping, refused-order cost, cash collection fee, confirmed orders per month, delivery rate, ad budget, payout fee to Egypt, SAR to EGP rate.

## Refused orders cost shipping but not product
A refused order returns to stock, so it costs only the return shipping and fees.

## The break-even delivery rate is the key number
Formula: (ads + orders x refused cost) / (orders x (price - cost - shipping - COD fee + refused cost)). Below this rate the month loses money.

## The second sheet shows profit at 40% to 80% delivery
The rates in its yellow column can be changed.

## Example numbers are not real prices
Replace them with the platform's replies. Update the SAR to EGP rate from the bank.
