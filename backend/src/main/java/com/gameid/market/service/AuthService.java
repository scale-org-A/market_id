package com.gameid.market.service;

import com.gameid.market.dto.*;
import com.gameid.market.entity.User;
import com.gameid.market.repository.UserRepository;
import com.gameid.market.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.*;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final JwtUtil jwtUtil;

    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByUsername(req.getUsername()))
            throw new RuntimeException("Username นี้ถูกใช้แล้ว");
        if (userRepository.existsByEmail(req.getEmail()))
            throw new RuntimeException("Email นี้ถูกใช้แล้ว");

        User.Role role;
        try {
            role = User.Role.valueOf(req.getRole().toUpperCase());
            if (role == User.Role.ADMIN) throw new RuntimeException("ไม่สามารถสร้าง ADMIN ได้");
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Role ไม่ถูกต้อง (BUYER หรือ SELLER)");
        }

        User user = User.builder()
                .username(req.getUsername())
                .email(req.getEmail())
                .password(passwordEncoder.encode(req.getPassword()))
                .role(role)
                .build();
        userRepository.save(user);

        UserDetails ud = userDetailsService.loadUserByUsername(user.getUsername());
        String token = jwtUtil.generateToken(ud);
        return AuthResponse.builder()
                .token(token)
                .username(user.getUsername())
                .role(user.getRole().name())
                .balance(user.getBalance())
                .build();
    }

    public AuthResponse login(LoginRequest req) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getUsername(), req.getPassword()));
        User user = userRepository.findByUsername(req.getUsername())
                .orElseThrow(() -> new RuntimeException("ไม่พบผู้ใช้"));
        UserDetails ud = userDetailsService.loadUserByUsername(user.getUsername());
        String token = jwtUtil.generateToken(ud);
        return AuthResponse.builder()
                .token(token)
                .username(user.getUsername())
                .role(user.getRole().name())
                .balance(user.getBalance())
                .build();
    }
}