import {useEffect,  useState} from 'react'
import Search from './components/Search.jsx'
import Spinner from './components/Spinner.jsx'
import MovieCard from './components/MovieCard.jsx'
import { useDebounce } from 'react-use'
import {getTrendingMovies, updateSearchCount } from './appwrite.js'


const API_BASE_URL = import.meta.env.PROD ? '/api/omdb' : 'https://www.omdbapi.com/';
const API_KEY = import.meta.env.VITE_OMDB_API_KEY;
const DEFAULT_MOVIE_QUERIES = ['Avengers', 'Batman', 'Pathaan', 'Krrish'];
const TRENDING_MOVIE_QUERIES = ['Star Wars', 'Sinners', 'Zootopia 2', 'Sarkar'];
const DEFAULT_RESULTS_LIMIT = 20;
const TRENDING_RESULTS_LIMIT = 5;

const normalizeMovie = (movie) => ({
  id: movie.imdbID,
  imdbID: movie.imdbID,
  title: movie.Title,
  poster_path: movie.Poster && movie.Poster !== 'N/A' ? movie.Poster : '',
  release_date: movie.Year || '',
  vote_average: null,
  original_language: 'N/A',
});

const dedupeMovies = (movies) =>
  Array.from(new Map(movies.map((movie) => [movie.id, movie])).values());

const mapTrendingMovie = (movie) => ({
  $id: movie.id,
  title: movie.title,
  searchTerm: movie.title,
  poster_url: movie.poster_path || '/no-movie.png',
});

const App = () =>{
  const [debouncedSearchTerm,setDebouncedSearchTerm] = useState(''); 
  const [searchTerm,setSearchTerm] = useState('');
  const [movieList,setMovieList] = useState([]); 
  const [errorMessage,setErrorMessage] = useState('');
  const [isLoading,setIsLoading] = useState(false);
  const [trendingMovies,setTrendingMovies] = useState([]);
  const [trendingError,setTrendingError] = useState('');


  useDebounce(() => setDebouncedSearchTerm(searchTerm),500,[searchTerm]);

  const fetchOmdbMovies = async (query, page = 1) => {
    const endpoint = import.meta.env.PROD
      ? `${API_BASE_URL}?s=${encodeURIComponent(query)}&type=movie&page=${page}`
      : `${API_BASE_URL}?apikey=${API_KEY}&s=${encodeURIComponent(query)}&type=movie&page=${page}`;
    const response = await fetch(endpoint);

    if(!response.ok){
      throw new Error(`OMDb request failed with status ${response.status}`)
    }

    const data = await response.json();

    if (data.Response === 'False') {
      return [];
    }

    return (data.Search || []).map(normalizeMovie);
  };

  const fetchMovies = async (query='') => {
    setIsLoading(true);
    setErrorMessage('');

    try{
      const activeQuery = query.trim();
      let normalizedMovies = [];

      if (activeQuery) {
        normalizedMovies = await fetchOmdbMovies(activeQuery);
      } else {
        const defaultMovieResponses = await Promise.all(
          DEFAULT_MOVIE_QUERIES.flatMap((term) => [1, 2].map((page) => fetchOmdbMovies(term, page)))
        );

        normalizedMovies = dedupeMovies(defaultMovieResponses.flat()).slice(0, DEFAULT_RESULTS_LIMIT);
      }

      if (!normalizedMovies.length) {
        setErrorMessage('Failed to fetch movies');
        setMovieList([]);
        return;
      }

      setMovieList(normalizedMovies);

      if(activeQuery && normalizedMovies.length > 0){
        try {
          await updateSearchCount(activeQuery,normalizedMovies[0]);
        } catch (metricsError) {
          console.error(`Search metrics update failed: ${metricsError}`);
        }
      }


    }catch(error){
       console.error(`Error fetching movies: ${error}`);
       setErrorMessage('Error fetching movies. Please try again later');
    }finally{
      setIsLoading(false);
    }
  }

  const loadTrendingMovies = async() => {
    setTrendingError('');

    try{
      const movies = await getTrendingMovies();

      if (movies?.length) {
        setTrendingMovies(movies);
        return;
      }

      const fallbackTrendingResponses = await Promise.all(
        TRENDING_MOVIE_QUERIES.map((term) => fetchOmdbMovies(term))
      );
      const fallbackTrendingMovies = dedupeMovies(fallbackTrendingResponses.flat())
        .slice(0, TRENDING_RESULTS_LIMIT)
        .map(mapTrendingMovie);

      setTrendingMovies(fallbackTrendingMovies);

      if (!fallbackTrendingMovies.length) {
        setTrendingError('Trending movies could not be loaded right now.');
      }
    }catch(error){
      console.error(`Error fetching trending movies: ${error}`);
      try {
        const fallbackTrendingResponses = await Promise.all(
          TRENDING_MOVIE_QUERIES.map((term) => fetchOmdbMovies(term))
        );
        const fallbackTrendingMovies = dedupeMovies(fallbackTrendingResponses.flat())
          .slice(0, TRENDING_RESULTS_LIMIT)
          .map(mapTrendingMovie);

        setTrendingMovies(fallbackTrendingMovies);
        setTrendingError(fallbackTrendingMovies.length ? '' : 'Trending movies could not be loaded right now.');
      } catch (fallbackError) {
        console.error(`Fallback trending fetch failed: ${fallbackError}`);
        setTrendingMovies([]);
        setTrendingError('Trending movies could not be loaded right now.');
      }
    }
  }
  
  useEffect(()=>{
    fetchMovies(debouncedSearchTerm);

  },[debouncedSearchTerm])

  useEffect(() => {
    loadTrendingMovies();
  },[]); 

  return (
    <main>
      <div className="pattern"/>
      <div className="wrapper">
        <header>
          
          <img src="./hero.png" alt="Hero Banner"/>
          <h1>
            Find <span className="text-gradient">Movies</span>You'll enjoy Without the Hassle
          </h1>
           <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm}/>
        </header>

        {(trendingMovies?.length > 0 || trendingError) && (
            <section className="trending">
              <h2>
                Trending Movies
              </h2>
              {trendingMovies?.length > 0 ? (
                <ul>
                  {trendingMovies.map((movie,index) => (
                    <li key={movie.$id}>
                      <p>{index+1}</p>
                      <img src={movie.poster_url} alt={movie.title || movie.searchTerm}/>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-red-500">{trendingError}</p>
              )}
            </section>
        )}

        <section className="all-movies">
          <h2>
            Movies
          </h2>
          {isLoading ? (
            <Spinner/>
          ) : errorMessage ? (
            <p className="text-red-500">{errorMessage  }</p>
          ):(
            <ul>
              {movieList.map((movie) => (
                <MovieCard key={movie.id} movie={movie}/>
              ))}
            </ul>
          )}
          

        </section>
      </div>
    
     
    </main>
  )
}

export default App
