import { Action, ActionPanel, Color, Icon, Widget } from "@raycast/api";
import { useCachedPromise, useCachedState } from "@raycast/utils";
import { useEffect } from "react";
import { countryName, previewSource, previewUrl } from "../utils/airlines";
import { fetchAirlinesQuietly } from "../utils/fetch";
import { airlineCodes, brandColor, OpenAirlineInfoAction, randomAirline, withIcons } from "../utils/widget";

interface Question {
  slug?: string;
  revealed: boolean;
}

// A quiz on airline icons: one ring with the icon inside, as a silhouette until the reveal fills it in
export default function WhoseSymbolIsThis() {
  // The quiet fetch falls back to the bundled list, so the card never needs a toast
  const { data: airlines = [], isLoading } = useCachedPromise(fetchAirlinesQuietly, [], {
    onError: () => undefined,
  });

  // Raycast stops a hidden widget and starts it again on the next show, so the question lives in the cache:
  // reopening Root Search shows the same airline, revealed or not, until Reveal, Skip or Next changes it.
  const [{ slug, revealed }, setQuestion] = useCachedState<Question>(
    "whose-symbol-is-this",
    { revealed: false },
    // Write at once: the widget may be stopped moments after an action.
    { cacheWriteDebounce: 0 },
  );

  const airline = withIcons(airlines).find((a) => a.slug === slug);
  const next = () => setQuestion({ slug: randomAirline(airlines)?.slug, revealed: false });

  // The first question, or a new one when the asked airline left the collection
  useEffect(() => {
    if (airlines.length && !airline) next();
  }, [airlines.length, airline?.slug]);

  const url = airline ? previewUrl(airline, "icon") : undefined;
  const icon = airline ? previewSource(airline, "icon") : undefined;

  return (
    <Widget.Gauges
      isLoading={isLoading}
      actions={
        airline && (
          <ActionPanel>
            {revealed ? (
              <Action title="Next Airline" icon={Icon.Shuffle} onAction={next} />
            ) : (
              <Action
                title="Reveal"
                icon={Icon.Eye}
                onAction={() => setQuestion((question) => ({ ...question, revealed: true }))}
              />
            )}
            {revealed && <OpenAirlineInfoAction airline={airline} />}
            {!revealed && <Action title="Skip" icon={Icon.Forward} onAction={next} />}
          </ActionPanel>
        )
      }
    >
      {airline && (
        <Widget.Gauges.Item
          // A ring with an icon shows its title only on hover: beside it, the reading sits on top and the subtitle under it
          title={revealed ? airline.name : "Whose Symbol Is This?"}
          value={revealed ? airline.name : "Whose Symbol Is This?"}
          // Before the reveal, the alliance or the country is the only hint
          subtitle={
            revealed
              ? airlineCodes(airline)
              : (airline.alliance ?? (airline.country ? countryName(airline.country) : undefined))
          }
          fraction={revealed ? 1 : 0}
          color={revealed ? (brandColor(airline) ?? Color.SecondaryText) : Color.SecondaryText}
          // Tinting the icon in one color leaves only its outline: the silhouette to guess from
          icon={revealed ? icon && { source: icon } : url && { source: url, tintColor: Color.PrimaryText }}
        />
      )}
      <Widget.EmptyState title="Whose Symbol Is This?" />
    </Widget.Gauges>
  );
}
