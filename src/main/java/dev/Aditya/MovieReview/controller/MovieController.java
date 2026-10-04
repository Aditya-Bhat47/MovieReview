package dev.Aditya.MovieReview.controller;

import java.util.List;
import java.util.Optional;

import dev.Aditya.MovieReview.entity.Movie;
import dev.Aditya.MovieReview.service.MovieService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class MovieController {

    private MovieService movieService;

    public MovieController(MovieService movieService){
        this.movieService=movieService;
    }

    @GetMapping
    public ResponseEntity<List<Movie>> getAllMovies(){
        List<Movie> movie=movieService.allMovies();
        return ResponseEntity.ok(movie);
    }

    @GetMapping("/{imdbId}")
    public ResponseEntity<Movie> getMovieById(@PathVariable String imdbId){
        return movieService.getMovieByImdbId(imdbId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Movie> addMovie(@RequestBody Movie movie) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(movieService.addMovie(movie));
    }

    @GetMapping("/search")
    public ResponseEntity<List<Movie>> getMovieByName(@RequestParam String name){
        return ResponseEntity.ok(movieService.search(name));
    }
}
