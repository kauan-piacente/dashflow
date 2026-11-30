package com.senai.backend_java;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.senai.backend_java.config.ApiException;
import com.senai.backend_java.config.AppProperties;
import com.senai.backend_java.controllers.ErroHandler;
import com.senai.backend_java.dto.AtualizarPerfilRequest;
import com.senai.backend_java.dto.RedefinirSenhaRequest;
import com.senai.backend_java.dto.UploadDTO.LinhaEnvio;
import com.senai.backend_java.models.Profile;
import com.senai.backend_java.models.StatusUsuario;
import com.senai.backend_java.models.TokenRecuperacaoSenha;
import com.senai.backend_java.models.Usuario;
import com.senai.backend_java.repositories.TokenRecuperacaoSenhaRepository;
import com.senai.backend_java.repositories.UsuarioRepository;
import com.senai.backend_java.security.JwtService;
import com.senai.backend_java.services.AuthService;
import com.senai.backend_java.services.ClienteValidacaoService;

class BackendJavaApplicationTests {

	@Test
	void validacaoRejeitaDataInexistenteENullELerMoedaCaseInsensitive() {
		ClienteValidacaoService validacao = new ClienteValidacaoService();

		LinhaEnvio dataInvalida = new LinhaEnvio(
				2, "CLI-01", "Empresa A", "Ana", "Tecnologia", "A",
				"r$ 1.250,50", "Cloud", "31/02/2025", "Joinville", "SC");
		LinhaEnvio valida = new LinhaEnvio(
				3, "CLI-02", "Empresa B", "Bruno", "Saúde", "B",
				"r$ 2.500,00", "Backup", "15/01/2025", "Blumenau", "SC");
		LinhaEnvio duplicada = new LinhaEnvio(
				4, "CLI-02", "Empresa C", "Bruno", "Saúde", "B",
				"3000", "Backup", "16/01/2025", "Blumenau", "SC");

		var resultados = validacao.validar(Arrays.asList(dataInvalida, null, valida, duplicada));
		assertEquals(4, resultados.size());

		assertFalse(resultados.get(0).valida(), "31/02/2025 deve ser rejeitada");
		assertFalse(resultados.get(1).valida(), "Linha nula deve ser rejeitada sem NPE");
		assertTrue(resultados.get(2).valida(), "Linha válida com r$ minúsculo deve passar");
		assertEquals("2500.00", resultados.get(2).valores().get("faturamento_anual"));
		assertFalse(resultados.get(3).valida(), "Código duplicado deve ser rejeitado");
	}

	@Test
	void jwtServiceGeraEValidaTokenECarregaSubject() {
		AppProperties props = new AppProperties(
				new AppProperties.Jwt("QGNjUmZVallYbjJyNXU4eC9BP0QoRytLYlBkU2dWa1k=", 60),
				null, null, null, null);
		JwtService jwtService = new JwtService(props);

		Usuario u = new Usuario();
		u.setEmail("ana@empresa.com");
		u.setPerfil(Profile.USER);
		u.setStatus(StatusUsuario.APROVADO);

		String token = jwtService.gerar(u);
		assertEquals("ana@empresa.com", jwtService.extrairEmailValidado(token));
	}

	@Test
	void atualizarPerfilPermiteApagarTelefoneComNull() {
		UsuarioRepository userRepo = mock(UsuarioRepository.class);
		TokenRecuperacaoSenhaRepository tokenRepo = mock(TokenRecuperacaoSenhaRepository.class);
		PasswordEncoder encoder = new BCryptPasswordEncoder();
		JwtService jwtService = new JwtService(new AppProperties(
				new AppProperties.Jwt("QGNjUmZVallYbjJyNXU4eC9BP0QoRytLYlBkU2dWa1k=", 60),
				null, null, null, null));
		AuthService authService = new AuthService(userRepo, tokenRepo, encoder, jwtService, false);

		Usuario u = new Usuario();
		u.setNome("Ana");
		u.setEmail("ana@empresa.com");
		u.setTelefone("47999999999");
		u.setPerfil(Profile.USER);
		u.setStatus(StatusUsuario.APROVADO);

		when(userRepo.findByEmailIgnoreCase("ana@empresa.com")).thenReturn(Optional.of(u));
		when(userRepo.save(any(Usuario.class))).thenAnswer(inv -> inv.getArgument(0));

		var resp = authService.atualizarPerfil("ana@empresa.com",
				new AtualizarPerfilRequest("Ana Silva", "ana@empresa.com", null));

		assertNull(u.getTelefone(), "Telefone deve ser limpo quando enviado null");
		assertNull(resp.usuario().telefone());
	}

	@Test
	void redefinirSenhaBloqueiaTokenAposCincoTentativasErradas() {
		UsuarioRepository userRepo = mock(UsuarioRepository.class);
		TokenRecuperacaoSenhaRepository tokenRepo = mock(TokenRecuperacaoSenhaRepository.class);
		PasswordEncoder encoder = new BCryptPasswordEncoder();
		JwtService jwtService = new JwtService(new AppProperties(
				new AppProperties.Jwt("QGNjUmZVallYbjJyNXU4eC9BP0QoRytLYlBkU2dWa1k=", 60),
				null, null, null, null));
		AuthService authService = new AuthService(userRepo, tokenRepo, encoder, jwtService, false);

		Usuario u = new Usuario();
		u.setEmail("ana@empresa.com");
		TokenRecuperacaoSenha token = new TokenRecuperacaoSenha();
		token.setUsuario(u);
		token.setCodigoHash(encoder.encode("123456"));
		token.setExpiraEm(LocalDateTime.now().plusMinutes(10));
		token.setUsado(false);
		token.setTentativas(4);

		when(userRepo.findByEmailIgnoreCase("ana@empresa.com")).thenReturn(Optional.of(u));
		when(tokenRepo.findTopByUsuarioIdAndUsadoFalseOrderByCriadoEmDesc(nullable(Long.class)))
				.thenReturn(Optional.of(token));

		ApiException ex = assertThrows(ApiException.class, () ->
				authService.redefinirSenha(new RedefinirSenhaRequest("ana@empresa.com", "000000", "Senha123")));

		assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
		assertEquals(5, token.getTentativas());
		assertTrue(token.isUsado(), "Token deve ser invalidado na 5ª tentativa incorreta");
	}

	@Test
	void erroHandlerTrataConflitoERepassaAccessDenied() {
		ErroHandler handler = new ErroHandler();

		var respConflito = handler.tratarConflitoIntegridade(new DataIntegrityViolationException("dup"));
		assertEquals(HttpStatus.CONFLICT, respConflito.getStatusCode());

		assertThrows(AccessDeniedException.class, () ->
				handler.tratarErroGenerico(new AccessDeniedException("negado")));

		var resp500 = handler.tratarErroGenerico(new RuntimeException("detalhe sql interno"));
		assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, resp500.getStatusCode());
		assertEquals("Erro interno no servidor.", resp500.getBody().get("mensagem"));
	}
}
