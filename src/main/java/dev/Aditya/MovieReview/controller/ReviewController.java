package dev.Aditya.MovieReview.controller;

import dev.Aditya.MovieReview.entity.Review;
import dev.Aditya.MovieReview.record.ReviewRequest;
import dev.Aditya.MovieReview.service.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/review")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping
    public ResponseEntity<Review> createReview(@RequestBody ReviewRequest req,
                                               Authentication auth) {
        Review rev = reviewService.createReview(req.reviewBody(), req.rating(),
                req.imdbId(), auth.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(rev);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Review> updateReview(@PathVariable Long id,
                                               @RequestBody ReviewRequest req,
                                               Authentication auth) {
        return ResponseEntity.ok(reviewService.updateReview(
                id, req.reviewBody(), req.rating(),
                auth.getName(), isAdmin(auth)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReview(@PathVariable Long id,
                                             Authentication auth) {
        reviewService.deleteReview(id,
                auth.getName(), isAdmin(auth));
        return ResponseEntity.noContent().build();
    }

    private boolean isAdmin(Authentication auth) {
        return auth.getAuthorities().stream().anyMatch(
                a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}
