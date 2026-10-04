package dev.Aditya.MovieReview.repository;

import dev.Aditya.MovieReview.entity.Movie;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;

@Repository
public interface MovieRepository extends JpaRepository<Movie,Long> {

    Optional<Movie> findMovieByImdbId(String imdbId);

    List<Movie> findByTitleContainingIgnoreCase(String title);

}
