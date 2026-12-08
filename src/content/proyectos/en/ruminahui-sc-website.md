---
title: 'Rumiñahui S.C. club website'
summary: Official site of a neighborhood football club founded in 1989, with fixtures, results, standings, news and squad, which the club updates itself without coding.
translationKey: web-ruminahui-sc
maturity: demostrado
domain: software
origin: kobalytics
role: Design and development
period: '2026'
year: 2026
stack: [Next.js, TypeScript, static site, Cloudflare Pages]
url: https://ruminahuisc.com/
repo: https://github.com/Kevinsiq/ruminahui-sc
tags: [web development, sports]
---

Rumiñahui S.C. is a neighborhood football club from El Pedregal, Ecuador, founded in 1989. It is my family's club, and its official website is Kobalytics' first published project.

## Problem

The club needed its own place to publish fixtures, results, league standings, news and the squad. Those who maintain it do not code, so it had to be updatable without touching code.

## Solution

- **All content lives in data files** (fixtures, standings, news, players, sponsors). Updating the site means editing a file and publishing; if a value is malformed, publishing reports which file has the error.
- **Standings are computed automatically:** games played and goals for and against go in, and the site computes points, goal difference and positions.
- **The next match** appears on the home page with a countdown; once the result is entered, it moves to "Results" on its own.
- **A step-by-step guide** explains how to edit each part from GitHub.

## How it is built

Next.js with TypeScript, exported as a static site and published for free on Cloudflare Pages. Pages: home, squad, fixtures and news, each news item with its own page.

## Limits

- Updates depend on someone from the club editing the files; there is no admin panel.
