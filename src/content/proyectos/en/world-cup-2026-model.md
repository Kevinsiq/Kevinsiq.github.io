---
title: 'Probability model for the 2026 World Cup'
summary: A data pipeline and Poisson model that estimates, for each 2026 World Cup match, the probability of a win, draw, goals and exact score, built from more than 50,000 international matches.
translationKey: modelo-mundial-2026
maturity: en-desarrollo
domain: machine-learning
origin: kobalytics
role: Data and modeling
period: '2026'
year: 2026
stack: [Python, pandas, SciPy, Parquet, DVC]
tags: [sports, Poisson model, open data]
---

A Kobalytics project of my own: a model that estimates how likely each result is in 2026 World Cup matches.

## Problem

Before a match there are plenty of opinions and few numbers. The question is concrete: given what we know about each team, **how likely is a win, a draw or a loss, how many goals will there be, and what is the most likely score?**

## Data

Everything comes from open sources, organized in layers (bronze, silver and gold):

- **Bronze:** international results since 1872, World Cup history, expected goals (xG) from leagues and tournaments, StatsBomb event data (Copa América 2024, Euro 2024 and the 2023 Women's World Cup) and player data.
- **Silver:** more than 51,000 international matches normalized into a single format.
- **Gold:** the 48 teams and the 72 group-stage matches, with each team's attack and defense strength and recent form.

Files are stored as Parquet (down from 390 MB to 80 MB) and versioned with DVC.

## Model

- Each team has an **attack and a defense parameter**. A match's expected goals combine one team's attack with the opponent's defense, relative to the tournament average (a simplified version of the Dixon-Coles model).
- Home advantage only applies to the team playing in its own country.
- From those expected goals, a **Poisson distribution** gives the matrix of possible scores and, from it, the probabilities of a win, a draw, over or under 2.5 goals, both teams scoring and the most likely exact scores.
- The model's probabilities are compared with the ones implied by the market to see where they differ.

## Status

In progress: the data pipeline and the model work for any group-stage match. The model still has to be validated against matches already played, and an interactive version published.

## Limits

- Poisson assumes each team's goals are independent; in practice that is not always true.
- A team's strength changes with call-ups and injuries, which the model does not yet include.
