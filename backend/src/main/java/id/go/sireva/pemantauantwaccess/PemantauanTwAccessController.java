package id.go.sireva.pemantauantwaccess;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pemantauan-tw-access")
public class PemantauanTwAccessController {

    private final PemantauanTwAccessService service;

    public PemantauanTwAccessController(PemantauanTwAccessService service) {
        this.service = service;
    }

    @GetMapping
    public PemantauanTwAccessResponse find(@RequestParam String scope) {
        return service.find(scope);
    }

    @PutMapping
    public PemantauanTwAccessResponse save(@RequestBody PemantauanTwAccessRequest request) {
        return service.save(request);
    }
}