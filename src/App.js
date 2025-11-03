import './App.css';
import 'bootstrap/dist/css/bootstrap.css';
import {useCallback, useEffect, useState} from 'react';
import AddFavorites from './components/AddFavorites';
import FilmList from './components/FilmList';
import FilmListHeading from './components/FilmListHeading';
import RemoveFavorites from './components/RemoveFavorites';
import SearchBox from './components/SearchBox';

const OMDB_API_ENDPOINT = process.env.REACT_APP_OMDB_API_ENDPOINT || 'https://www.omdbapi.com/';
const OMDB_API_KEY = process.env.REACT_APP_OMDB_API_KEY || '';
const STORAGE_KEY = 'your-favorites';

/**
 * Root component that powers the movie search and favorites workflow.
 * @return {JSX.Element}
 */
const App = () => {
  const [films, setFilms] = useState([]);
  const [favoriteFilms, setFavoriteFilms] = useState([]);
  const [searchFilm, setSearchFilm] = useState('');

  useEffect(() => {
    try {
      const storedFavorites = localStorage.getItem(STORAGE_KEY);
      if (!storedFavorites) {
        return;
      }

      const parsedFavorites = JSON.parse(storedFavorites);
      if (Array.isArray(parsedFavorites)) {
        setFavoriteFilms(parsedFavorites);
      }
    } catch (error) {
      console.error('Failed to load favorites from storage.', error);
    }
  }, []);

  useEffect(() => {
    if (!OMDB_API_KEY) {
      console.error('OMDb API key is missing. Check your environment configuration.');
      setFilms([]);
      return undefined;
    }

    const trimmedSearch = searchFilm.trim();
    if (!trimmedSearch) {
      setFilms([]);
      return undefined;
    }

    const controller = new AbortController();

    /**
     * Fetches matching films from the OMDb API.
     * @return {Promise<void>}
     */
    const fetchFilms = async () => {
      try {
  const endpoint = `${OMDB_API_ENDPOINT}?s=${encodeURIComponent(trimmedSearch)}&apikey=${OMDB_API_KEY}`;
        const response = await fetch(endpoint, {signal: controller.signal});

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const data = await response.json();
        setFilms(Array.isArray(data.Search) ? data.Search : []);
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Unable to fetch films from OMDb.', error);
          setFilms([]);
        }
      }
    };

    fetchFilms();

    return () => controller.abort();
  }, [searchFilm]);

  /**
   * Applies an update to the favorites collection and persists the result.
   * @param {function(Array<Object>):Array<Object>} updater Callback that derives the new favorites.
   * @return {void}
   */
  const updateFavorites = useCallback((updater) => {
    setFavoriteFilms((previousFavorites) => {
      const nextFavorites = updater(previousFavorites);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextFavorites));
      return nextFavorites;
    });
  }, []);

  /**
   * Adds the provided film to the favorites list if it is not already included.
   * @param {Object} film Film metadata from the OMDb API.
   * @return {void}
   */
  const addFavoriteFilm = useCallback((film) => {
    updateFavorites((previousFavorites) => {
      if (previousFavorites.some(({imdbID}) => imdbID === film.imdbID)) {
        return previousFavorites;
      }

      return [...previousFavorites, film];
    });
  }, [updateFavorites]);

  /**
   * Removes the provided film from the favorites list.
   * @param {Object} film Film metadata from the OMDb API.
   * @return {void}
   */
  const removeFavoriteFilm = useCallback((film) => {
    updateFavorites((previousFavorites) =>
      previousFavorites.filter(({imdbID}) => imdbID !== film.imdbID)
    );
  }, [updateFavorites]);

  return (
    <div className="App container-fluid film-css">
      <div className="row d-flex align-items-center mb-4">
        <FilmListHeading heading="Films" />
        <SearchBox searchFilm={searchFilm} setSearchFilm={setSearchFilm} />
      </div>

      <div className="row">
        <FilmList films={films} favoritesChosen={addFavoriteFilm} favorites={AddFavorites} />
      </div>

      <div className="row d-flex align-items-center mt-4 mb-4">
        <FilmListHeading heading="Your Favorites" />
      </div>

      <div className="row">
        <FilmList
          films={favoriteFilms}
          favoritesChosen={removeFavoriteFilm}
          favorites={RemoveFavorites}
        />
      </div>
    </div>
  );
};

export default App;
