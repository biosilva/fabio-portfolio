import type { ImageMetadata } from "astro";

import trueWealth from "../assets/images/cards/true-wealth.png";
import tradingWorkbench from "../assets/images/cards/trading-workbench.png";
import bankingSuite from "../assets/images/cards/banking-suite.png";
import vestedBenefits from "../assets/images/cards/vested-benefits.png";
import pipe from "../assets/images/cards/pipe.png";
import pillar3a from "../assets/images/cards/pillar-3a.png";
import migrolino from "../assets/images/cards/migrolino.png";
import doorz from "../assets/images/cards/doorz.png";

export interface Project {
  href: string;
  label: string;
  title: string;
  description: string;
  /** Optional result line under the description */
  detail?: string;
  image: ImageMetadata;
  imageAlt: string;
}

/** The four featured case studies (home page and top of the Work page). */
export const selectedWork: Project[] = [
  {
    href: "/redesign_tw",
    label: "True Wealth · Web & mobile",
    title: "True Wealth app redesign",
    description: "One investment strategy across every product",
    detail: "Completion of funding and recurring payments went from 25% to 50%.",
    image: trueWealth,
    imageAlt: "Asset allocation donut chart from the True Wealth app",
  },
  {
    href: "/trading_workbench",
    label: "ti&m for VZ · Trading",
    title: "Trading Workbench",
    description: "A trading platform for beginners and professionals",
    detail: "Custom dashboards, real-time data and a mobile version.",
    image: tradingWorkbench,
    imageAlt: "Portfolio summary widget with an intraday price chart",
  },
  {
    href: "/bankingsuite_elounge",
    label: "ti&m for CIC · E-banking",
    title: "Banking Suite & eLounge",
    description: "An award-winning white-label e-banking platform",
    detail: "Best of Swiss Web and Best of Swiss Apps 2020.",
    image: bankingSuite,
    imageAlt: "Account balance with a year-to-date performance chart",
  },
  {
    href: "/vested_benefits_onboarding",
    label: "True Wealth · Onboarding",
    title: "Vested benefits onboarding",
    description: "Bringing existing users into a new pension product",
    detail: "First users completed the full onboarding, including the asset transfer.",
    image: vestedBenefits,
    imageAlt: "The four onboarding stages, two of them completed",
  },
];

/** The other case studies (Work page). */
export const moreWork: Project[] = [
  {
    href: "/pipe_design_system",
    label: "ti&m · Design system",
    title: "Pipe design system",
    description: "One system for the banking and trading suites",
    image: pipe,
    imageAlt: "Four Pipe widgets in a grid",
  },
  {
    href: "/3a_retirement",
    label: "True Wealth · Pension",
    title: "Pillar 3a retirement",
    description: "Planning pillar 3a withdrawals at retirement age",
    image: pillar3a,
    imageAlt: "Pillar 3a payout chart by year",
  },
  {
    href: "/migrolino",
    label: "migrolino · Retail",
    title: "Jubiläums Couponing",
    description: "Two daily games that gave shoppers a reason to come back",
    image: migrolino,
    imageAlt: "Two dice from the Shake the Dice game",
  },
  {
    href: "/doorz",
    label: "doorz · Startup",
    title: "doorz.io",
    description: "Only experiences matter",
    image: doorz,
    imageAlt: "The doorz logo",
  },
];
