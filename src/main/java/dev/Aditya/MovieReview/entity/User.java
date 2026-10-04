package dev.Aditya.MovieReview.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "user_to_Movie_page")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false,unique = true)
    private String userName;

    @Column(nullable = false)
    private String Password;

    @Column(nullable = false)
    private String role="USER";

    public User(String userName, String password, String role) {
        this.userName = userName;
        Password = password;
        this.role = role;
    }
}
