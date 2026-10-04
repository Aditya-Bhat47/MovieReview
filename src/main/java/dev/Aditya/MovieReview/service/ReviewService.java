package dev.Aditya.MovieReview.service;

import dev.Aditya.MovieReview.entity.Movie;
import dev.Aditya.MovieReview.entity.Review;
import dev.Aditya.MovieReview.entity.User;
import dev.Aditya.MovieReview.repository.MovieRepository;
import dev.Aditya.MovieReview.repository.ReviewRepository;
import dev.Aditya.MovieReview.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final MovieRepository movieRepository;
    private final UserRepository userRepository;

    public ReviewService(ReviewRepository reviewRepository,
                         MovieRepository movieRepository,
                         UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.movieRepository = movieRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Review createReview(String body, Integer rating,
                               String imdbId, String username) {
        validate(body, rating);
        Movie movie = movieRepository.findMovieByImdbId(imdbId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus
                        .NOT_FOUND, "Movie not found"));
        User user = userRepository.findByUserName(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus
                        .UNAUTHORIZED, "Unknown user"));
        Review review = new Review(body.trim());
        review.setRating(rating);
        review.setMovie(movie);
        review.setUser(user);
        return reviewRepository.save(review);
    }

    @Transactional
    public Review updateReview(Long id, String body, Integer rating,
                               String username, boolean admin) {
        validate(body, rating);
        Review review = find(id);
        checkOwner(review, username, admin);
        review.setBody(body.trim());
        review.setRating(rating);
        return reviewRepository.save(review);
    }

    @Transactional
    public void deleteReview(Long id, String username, boolean admin) {
        Review review = find(id);
        checkOwner(review, username, admin);
        reviewRepository.delete(review);
    }

    private Review find(Long id) {
        return reviewRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus
                        .NOT_FOUND, "Review not found"));
    }

    private void checkOwner(Review r, String username, boolean admin) {
        boolean owner = r.getUser() != null && r.getUser().getUserName()
                .equals(username);
        if (!owner && !admin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only change your own reviews");
        }
    }

    private void validate(String body, Integer rating) {
        if (body == null || body.isBlank() || body.length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Review text is required (max 2000 characters)");
        }
        if (rating == null || rating < 1 || rating > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Rating must be 1 to 5");
        }
    }
}
