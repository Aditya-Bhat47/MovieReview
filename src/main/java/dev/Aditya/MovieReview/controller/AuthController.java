package dev.Aditya.MovieReview.controller;


import dev.Aditya.MovieReview.entity.User;
import dev.Aditya.MovieReview.repository.UserRepository;
import dev.Aditya.MovieReview.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    record AuthRequest(String username, String password) {}
    record AuthResponse(String token, String username, String role) {}

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthController(UserRepository users,
                          PasswordEncoder encoder,
                          JwtService jwt) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody AuthRequest req) {
        String name = req.username() == null ? "" : req.username().trim();
        if (name.length() < 3 || name.length() > 30
                || req.password() == null || req.password().length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid username or password");
        }
        if (users.existsByUserName(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username taken");
        }
        User u = new User();
        u.setUserName(name);
        u.setPassword(encoder.encode(req.password()));
        users.save(u);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new AuthResponse(jwt.generate(u),
                        u.getUserName(), u.getRole()));
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody AuthRequest req) {
        User u = users.findByUserName(req.username() == null ?
                        "" : req.username().trim())
                .filter(x -> encoder.matches(req.password() == null ?
                        "" : req.password(), x.getPassword()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Bad credentials"));
        return new AuthResponse(jwt.generate(u), u.getUserName(), u.getRole());
    }
}
