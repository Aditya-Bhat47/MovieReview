package dev.Aditya.MovieReview.service;

import java.util.List;
import java.util.Optional;

import dev.Aditya.MovieReview.entity.Movie;
import dev.Aditya.MovieReview.repository.MovieRepository;
import org.springframework.stereotype.Service;

@Service
public class MovieService {

    private MovieRepository movieRepository;

    public MovieService(MovieRepository movieRepository){
        this.movieRepository=movieRepository;
    }

    public List<Movie> allMovies(){
        return movieRepository.findAll();
    }

    public Optional<Movie> getMovieByImdbId(String imdbId) {
        return movieRepository.findMovieByImdbId(imdbId);
    }

    public Movie addMovie(Movie movie) {
        return movieRepository.save(movie);
    }

    public List<Movie> search(String name){
        List<Movie> list=movieRepository.findByTitleContainingIgnoreCase(name);
        return list;
    }
}
