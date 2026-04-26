package com.example.demo.controllers; 

import com.example.demo.models.Article; 
import com.example.demo.services.ArticleService; 
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/articles") 
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:3000"})
public class ArticleController {

    @Autowired
    private ArticleService articleService;

    @GetMapping
    public List<Article> listarArticulos() {
        return articleService.obtenerTodos();
    }

    @PostMapping
    public Article crearArticulo(@RequestBody Article article) {
        return articleService.guardarArticulo(article);
    }
}