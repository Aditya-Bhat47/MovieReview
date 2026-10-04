package dev.Aditya.MovieReview.entity;


import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "movies")
public class Movie {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false,unique = true)
    private String imdbId;

    @Column(nullable = false)
    private String title;

    @Column(length = 500)
    private String trailerLink;

    private String releaseDate;

    private String poster;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "movie_genres",joinColumns = @JoinColumn(name="movie_id"))
    private List<String> genres=new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "movie_backdrops",joinColumns = @JoinColumn(name = "movie_id"))
    private List<String> backDrops=new ArrayList<>();

    @OneToMany(mappedBy = "movie",cascade = CascadeType.ALL)
    @JsonManagedReference
    private List<Review> reviewIds=new ArrayList<>();

    public Movie(String imdbId, String title, String trailerLink,
                 String releaseDate, String poster, List<String> genres,
                 List<String> backDrops) {
        this.imdbId = imdbId;
        this.title = title;
        this.trailerLink = trailerLink;
        this.releaseDate = releaseDate;
        this.poster = poster;
        this.genres = genres;
        this.backDrops = backDrops;
    }

    public Double getAverageRating() {
        return Math.round(reviewIds.stream()
                .filter(x -> x.getRating() != null)
                .mapToInt(Review::getRating)
                .average().orElse(0) * 10) / 10.0;
    }
}
