import type { DisasterType } from "./schema";

/**
 * Short, general safety reminders. They are NOT a replacement for official
 * guidance or for calling the national emergency number 112.
 */
export const TIPS: Record<DisasterType, string[]> = {
  flood: [
    "Move to higher ground. Do not walk or drive through moving flood water.",
    "Switch off electricity at the main switch if it is safe to reach it.",
    "Keep drinking water, medicines and a phone charger with you.",
  ],
  earthquake: [
    "Drop, cover and hold on under a sturdy table. Stay away from windows.",
    "After shaking stops, leave the building by the stairs and go to an open area.",
    "Do not enter damaged buildings. Expect aftershocks.",
  ],
  fire: [
    "Leave immediately and stay low under smoke. Do not use lifts.",
    "Close doors behind you to slow the fire. Do not go back for belongings.",
    "Call 112 or the fire service (101) from a safe place.",
  ],
  cyclone: [
    "Stay indoors away from windows, or move to the nearest shelter if told to.",
    "Keep a torch, water, dry food and medicines ready.",
    "Do not go outside during the calm eye of the storm.",
  ],
  landslide: [
    "Move away from the slope, to the side and not downhill along the path of debris.",
    "Stay away from the area. More slides can follow.",
    "Warn neighbours on the way if it is safe to do so.",
  ],
  medical: [
    "Call 112 or an ambulance (108) now if the person is not breathing or is unconscious.",
    "Press firmly on bleeding with a clean cloth. Do not move a person with a possible neck or back injury.",
    "Stay with the person until help arrives.",
  ],
  other: [
    "Move to a safe place away from danger and call 112 if life is at risk.",
    "Keep your phone charged and stay where volunteers can find you.",
  ],
};
