import React from 'react';
import { useContextualPanel } from './hooks/useContextualPanel';
import { ContinentContextView } from './contexts/ContinentContextView';
import { NaturalEventContextView } from './contexts/NaturalEventContextView';
import { RegionContextView } from './contexts/RegionContextView';
import { CityContextView } from './contexts/CityContextView';
import { CountryContextView } from './contexts/CountryContextView';
import { MarkerContextView } from './contexts/MarkerContextView';
import { LocationContextView } from './contexts/LocationContextView';

/**
 * Top-level contextual inspector coordinator.
 * Resolves the active geographic or event selection and delegates rendering
 * to the corresponding specialized context view.
 */
export const ContextualPanel: React.FC = () => {
  const {
    activeTarget,
    copied,
    bookmarked,
    handleClose,
    handleCopyCoords,
    triggerBookmarkedFeedback,
  } = useContextualPanel();

  if (!activeTarget) return null;

  switch (activeTarget.kind) {
    case 'continent':
      return <ContinentContextView continent={activeTarget.data} onClose={handleClose} />;

    case 'event':
      return (
        <NaturalEventContextView
          event={activeTarget.data}
          bookmarked={bookmarked}
          onBookmarkFeedback={triggerBookmarkedFeedback}
          onClose={handleClose}
        />
      );

    case 'region':
      return (
        <RegionContextView
          region={activeTarget.data}
          copied={copied}
          bookmarked={bookmarked}
          onCopyCoords={handleCopyCoords}
          onBookmarkFeedback={triggerBookmarkedFeedback}
          onClose={handleClose}
        />
      );

    case 'city':
      return (
        <CityContextView
          city={activeTarget.data}
          copied={copied}
          bookmarked={bookmarked}
          onCopyCoords={handleCopyCoords}
          onBookmarkFeedback={triggerBookmarkedFeedback}
          onClose={handleClose}
        />
      );

    case 'country':
      return (
        <CountryContextView
          country={activeTarget.data}
          copied={copied}
          bookmarked={bookmarked}
          onCopyCoords={handleCopyCoords}
          onBookmarkFeedback={triggerBookmarkedFeedback}
          onClose={handleClose}
        />
      );

    case 'marker':
      return <MarkerContextView marker={activeTarget.data} onClose={handleClose} />;

    case 'location':
      return (
        <LocationContextView
          location={activeTarget.data}
          copied={copied}
          onCopyCoords={handleCopyCoords}
          onClose={handleClose}
        />
      );

    default:
      return null;
  }
};
