/**
 * Duration and crew-size estimates shown on a service page.
 *
 * The API has no duration field yet, so these are the same fixed estimates the
 * website publishes on its pricing pages. Ported verbatim so the app never
 * quotes a different duration than the site for the same service. When the CRM
 * grows a real duration field, delete this file and read it from the API.
 */

export type ServiceEstimate = {
  time: string;
  timeNote?: string;
  manpower: string;
  manpowerNote?: string;
};

/**
 * Estimates only apply to the service families the website covers. Anything
 * else returns null and the estimate block is not rendered at all, rather than
 * showing a made-up number.
 */
export function resolveServiceEstimate(params: {
  serviceName?: string | null;
  subServiceName?: string | null;
  categoryName?: string | null;
}): ServiceEstimate | null {
  const haystack = [params.serviceName, params.categoryName]
    .map((value) => value ?? '')
    .join(' ');
  const subName = params.subServiceName ?? '';

  const isDeepClean = /deep[\s-]*clean/i.test(haystack);
  const isSofa = /sofa/i.test(haystack);
  const isFridge = /fridge/i.test(haystack);
  const isMattress = /mattress/i.test(haystack);
  const isKitchen = /kitchen/i.test(haystack);
  const isCarpet = /carpet/i.test(haystack);

  if (!isDeepClean && !isSofa && !isFridge && !isMattress && !isKitchen && !isCarpet) {
    return null;
  }

  if (isCarpet) {
    return {
      time: '1 to 2 hrs',
      manpower: '1 to 2 people',
      manpowerNote: 'depending on carpet area',
    };
  }

  if (isKitchen) {
    return { time: '2 to 4 hrs', manpower: '2 to 3 people' };
  }

  if (isMattress) {
    return {
      time: '1 to 1.5 hrs',
      timeNote: 'depending on mattress size and condition',
      manpower: '1 to 2 people',
      manpowerNote: 'depending on quantity',
    };
  }

  if (isFridge) {
    return { time: '1 to 1.5 hrs', manpower: '1 person' };
  }

  if (isSofa) {
    return /recliner/i.test(subName)
      ? { time: '2 to 3 hrs', manpower: '1 to 2 people' }
      : { time: '1 to 2 hrs', manpower: '1 to 2 people' };
  }

  // Remaining deep-cleaning sub-services.
  const isBathroom = /bathroom/i.test(subName);
  const withoutMachine = isBathroom && /without\s*machine/i.test(subName);
  const withMachine = isBathroom && !withoutMachine && /machine/i.test(subName);

  if (withMachine) return { time: '2 to 4 hrs', manpower: '1 to 2 people' };
  if (withoutMachine) return { time: '3 to 5 hrs', manpower: '1 to 2 people' };
  if (/balcony/i.test(subName)) return { time: '2 to 3 hrs', manpower: '1 to 2 people' };

  return { time: '6 to 8 hrs', manpower: '2 to 3 people' };
}
